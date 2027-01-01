"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { refreshCatalog } from "@/lib/catalog-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { nextSku } from "@/lib/sku";
import { rupeesToPaise, slugify } from "@/lib/format";
import { deleteMedia, saveProductImage } from "@/lib/storage";
import { MAX_SIZES } from "@/lib/sizes";
import { Prisma } from "@/generated/prisma/client";
import { detailsToText, MAX_DETAIL_ROWS, type DetailRow } from "@/lib/product-details";
import { MAX_OPTIONS, type ProductOptions } from "@/lib/pricing";
import { badgesSchema } from "@/lib/pages";

export type ProductFormState = { error?: string; errors?: Record<string, string>; saved?: boolean };

const optionalText = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => v || null);
const money = z
  .string()
  .trim()
  .regex(/^[\d,]+(\.\d{1,2})?$/, "Enter an amount in rupees, e.g. 28500")
  .transform((v) => rupeesToPaise(v));
const STATUSES = ["ACTIVE", "SOLD_OUT", "DRAFT", "ARCHIVED"] as const;

const productSchema = z.object({
  name: z.string().trim().min(3, "Name is too short.").max(150),
  slug: z.string().trim().max(160).optional(),
  sku: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9_\-]*$/, "Use only letters, numbers, - and _.")
    .default(""),
  categoryId: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || null),
  price: money,
  compareAtPrice: z.union([z.literal(""), money]).transform((v) => (v === "" ? null : v)),
  stock: z.coerce.number().int().min(0, "Stock can't be negative.").max(100000),
  status: z.enum(STATUSES),
  badge: optionalText,
  description: z.string().trim().max(5000).default(""),
});

/** Fields of the "details" step; only sent once a product type is chosen. All optional. */
const detailSchema = z.object({
  colour: optionalText,
  colourHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Choose a swatch colour.")
    .or(z.literal(""))
    .optional()
    .transform((v) => v || null),
  occasion: optionalText,
  lengthMetres: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v == null || (Number.isFinite(v) && v >= 1 && v <= 12), "Enter a length between 1 and 12 metres, or leave it empty."),
});

const optionSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_]{1,20}$/),
  label: z.string().trim().min(1).max(60),
  price: z.number().int().min(0).max(10_000_000_00),
});
const optionsSchema = z.object({
  blouse: z.array(optionSchema).max(MAX_OPTIONS, `Up to ${MAX_OPTIONS} blouse options.`),
  addOns: z.array(optionSchema).max(MAX_OPTIONS, `Up to ${MAX_OPTIONS} add-ons.`),
});

/** Reads the details rows sent as detailLabel / detailValue pairs, in order. */
function parseDetails(formData: FormData): { rows: DetailRow[]; error?: string } {
  const labels = formData.getAll("detailLabel").map((v) => String(v).trim());
  const values = formData.getAll("detailValue").map((v) => String(v).trim());
  const rows: DetailRow[] = [];
  for (let i = 0; i < Math.max(labels.length, values.length); i++) {
    const label = labels[i] ?? "";
    const value = values[i] ?? "";
    if (!label && !value) continue;
    if (!label) return { rows, error: `Add a name for the detail "${value.slice(0, 30)}", or clear it.` };
    if (!value) continue; // a name with nothing filled in is simply not shown
    if (label.length > 40) return { rows, error: `The detail name "${label.slice(0, 30)}…" is too long (40 letters max).` };
    if (value.length > 200) return { rows, error: `The ${label} detail is too long (200 letters max).` };
    rows.push({ label, value });
  }
  if (rows.length > MAX_DETAIL_ROWS) return { rows, error: `Please keep it to ${MAX_DETAIL_ROWS} details or fewer.` };
  return { rows };
}

function parseOptions(raw: FormDataEntryValue | null): { options?: ProductOptions; error?: string } {
  if (raw == null) return {};
  let json: unknown;
  try {
    json = JSON.parse(String(raw));
  } catch {
    return { error: "The options could not be read. Please try again." };
  }
  const parsed = optionsSchema.safeParse(json);
  if (!parsed.success) return { error: "Check the blouse options and add-ons: each needs a name and a price (0 or more)." };
  const ids = [...parsed.data.blouse, ...parsed.data.addOns].map((o) => o.id);
  if (new Set(ids).size !== ids.length) return { error: "Two options have the same code. Please remove one and add it again." };
  return { options: parsed.data };
}

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/** Whether a duplicate-value error is about this field (the database driver names the clashing index, e.g. Product_sku_key). */
function clashOn(e: Prisma.PrismaClientKnownRequestError, field: string) {
  return JSON.stringify(e.meta ?? {})
    .toLowerCase()
    .includes(field.toLowerCase());
}

/** This product's badges box: undefined = form didn't send it (keep), DbNull = use the common badges, [] = hidden, or its own list. */
function parseBadges(formData: FormData): { value?: Prisma.InputJsonValue | typeof Prisma.DbNull; error?: string } {
  const mode = formData.get("badgeMode");
  if (mode == null) return {};
  if (mode === "common") return { value: Prisma.DbNull };
  if (mode === "hidden") return { value: [] };
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("badges") ?? "[]"));
  } catch {
    return { error: "The badges could not be read. Please reload the page and try again." };
  }
  const parsed = badgesSchema.safeParse({ items: raw });
  if (!parsed.success) return { error: `Badges: ${parsed.error.issues[0].message}` };
  return { value: parsed.data.items };
}

/** A fresh unique stock code for the chosen category, shown in the product form. */
export async function suggestSku(categoryId: string): Promise<string> {
  await requireAdmin(["OWNER", "MANAGER"]);
  return nextSku(categoryId || null);
}

async function uploadImages(productId: string, files: File[], startOrder: number) {
  const real = files.filter((f) => f && f.size > 0);
  for (const [i, file] of real.entries()) {
    const url = await saveProductImage(file);
    await db.productImage.create({ data: { productId, url, sortOrder: startOrder + i } });
  }
}

const sizesSchema = z
  .array(
    z.object({
      key: z.string().regex(/^[\w-]{1,40}$/),
      label: z.string().trim().min(1, "Every size needs a name.").max(20, "Keep size names under 20 characters."),
      stock: z.number().int().min(0, "Size stock can't be negative.").max(100000),
      // Rupees as typed; empty = the product's selling price. Stored in paise.
      price: z
        .string()
        .trim()
        .max(12)
        .default("")
        .transform((v, ctx) => {
          if (v === "") return null;
          const paise = rupeesToPaise(v);
          if (!Number.isFinite(paise) || paise < 100 || paise > 10_000_000_00) {
            ctx.addIssue({ code: "custom", message: "A size price must be between ₹1 and ₹1,00,00,000, or left empty." });
            return z.NEVER;
          }
          return paise;
        }),
      image: z.string().max(500),
    }),
  )
  .max(MAX_SIZES, `Up to ${MAX_SIZES} sizes.`);
type SizeRow = z.infer<typeof sizesSchema>[number];

/** Sizes sent by the form; null when the sizes step was not shown (then the saved sizes are kept). */
function parseSizes(formData: FormData): { sizes: SizeRow[] | null; error?: string } {
  if (!formData.has("sizesShown")) return { sizes: null };
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("sizes") ?? "[]"));
  } catch {
    return { sizes: null, error: "The sizes could not be read. Please try again." };
  }
  const parsed = sizesSchema.safeParse(raw);
  if (!parsed.success) return { sizes: null, error: parsed.error.issues[0].message };
  const seen = new Set<string>();
  for (const z of parsed.data) {
    const k = z.label.toLowerCase();
    if (seen.has(k)) return { sizes: null, error: `Size ${z.label} is added twice.` };
    seen.add(k);
  }
  return { sizes: parsed.data };
}

/**
 * Saves the sizes of a product: new photos are uploaded, removed sizes and replaced photos are deleted,
 * and the product's stock becomes the total of the size stocks.
 */
async function saveSizes(productId: string, rows: SizeRow[], formData: FormData) {
  const old = await db.productSize.findMany({ where: { productId } });
  const oldImages = new Set(old.map((z) => z.image).filter(Boolean));
  const uploaded: string[] = [];
  const final: { label: string; stock: number; price: number | null; image: string | null; sortOrder: number }[] = [];
  try {
    for (const [i, r] of rows.entries()) {
      const file = formData.get(`sizeImage:${r.key}`);
      let image: string | null = null;
      if (file instanceof File && file.size > 0) {
        image = await saveProductImage(file);
        uploaded.push(image);
      } else if (r.image && oldImages.has(r.image)) {
        image = r.image; // only a photo this product already had, never a link typed into the form
      }
      final.push({ label: r.label, stock: r.stock, price: r.price, image, sortOrder: i });
    }
    await db.$transaction(async (tx) => {
      await tx.productSize.deleteMany({ where: { productId, label: { notIn: final.map((f) => f.label) } } });
      for (const f of final) {
        await tx.productSize.upsert({
          where: { productId_label: { productId, label: f.label } },
          create: { productId, ...f },
          update: { stock: f.stock, price: f.price, image: f.image, sortOrder: f.sortOrder },
        });
      }
      if (final.length > 0) await tx.product.update({ where: { id: productId }, data: { stock: final.reduce((n, f) => n + f.stock, 0) } });
    });
  } catch (e) {
    await Promise.all(uploaded.map((u) => deleteMedia(u).catch(() => undefined)));
    throw e;
  }
  // Photos no longer used by any size; a photo that past orders show is kept for the order history
  const kept = new Set(final.map((f) => f.image));
  const unused = [...oldImages].filter((u): u is string => Boolean(u) && !kept.has(u));
  const inOrders = new Set(
    (await db.orderItem.findMany({ where: { image: { in: unused } }, select: { image: true }, distinct: ["image"] })).map((i) => i.image),
  );
  await Promise.all(unused.filter((u) => !inOrders.has(u)).map((u) => deleteMedia(u).catch(() => undefined)));
}

/** Groups left with a single product are no longer colour groups. */
async function dropLonelyGroups(tx: Prisma.TransactionClient, groups: (string | null)[]) {
  for (const g of new Set(groups.filter((x): x is string => Boolean(x)))) {
    const members = await tx.product.findMany({ where: { colourGroup: g, status: { not: "ARCHIVED" } }, select: { id: true } });
    if (members.length < 2) await tx.product.updateMany({ where: { colourGroup: g }, data: { colourGroup: null } });
  }
}

/** Links this product with the chosen products as one design in different colours. */
async function saveColourLinks(productId: string, linkedIds: string[]) {
  const linked = [...new Set(linkedIds)].filter((id) => id !== productId);
  await db.$transaction(async (tx) => {
    const self = await tx.product.findUniqueOrThrow({ where: { id: productId }, select: { colourGroup: true } });
    const others = await tx.product.findMany({ where: { id: { in: linked } }, select: { id: true, colourGroup: true } });
    const touched = [self.colourGroup, ...others.map((o) => o.colourGroup)];
    if (others.length === 0) {
      if (self.colourGroup) await tx.product.update({ where: { id: productId }, data: { colourGroup: null } });
    } else {
      const group = self.colourGroup ?? others.find((o) => o.colourGroup)?.colourGroup ?? randomUUID();
      // Products that were in this group but are no longer ticked leave it
      if (self.colourGroup) {
        await tx.product.updateMany({
          where: { colourGroup: self.colourGroup, id: { notIn: [productId, ...others.map((o) => o.id)] } },
          data: { colourGroup: null },
        });
      }
      await tx.product.updateMany({ where: { id: { in: [productId, ...others.map((o) => o.id)] } }, data: { colourGroup: group } });
    }
    await dropLonelyGroups(tx, touched);
  });
}

/** Switches this product on or off in each hand-picked homepage section. */
async function saveHomeSections(productId: string, chosen: string[]) {
  const sections = await db.homeSection.findMany({ where: { source: "PRODUCTS" }, select: { id: true, productIds: true } });
  for (const s of sections) {
    const has = s.productIds.includes(productId);
    const want = chosen.includes(s.id);
    if (has === want) continue;
    await db.homeSection.update({
      where: { id: s.id },
      data: { productIds: want ? [...s.productIds, productId] : s.productIds.filter((id) => id !== productId) },
    });
  }
}

export async function saveProduct(productId: string | null, _prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), error: "Please fix the highlighted fields." };
  const d = parsed.data;
  if (d.compareAtPrice != null && d.compareAtPrice <= d.price) {
    return { errors: { compareAtPrice: "Original price must be higher than the selling price." } };
  }
  if (d.categoryId && !(await db.category.findUnique({ where: { id: d.categoryId }, select: { id: true } }))) {
    return { error: "That category no longer exists. Please choose another." };
  }

  // The details step only exists once a product type is chosen; without it, keep what is saved.
  const withDetails = !formData.has("detailsSkipped");
  let detailData: Prisma.ProductUpdateInput = {};
  if (withDetails) {
    const dd = detailSchema.safeParse(Object.fromEntries(formData));
    if (!dd.success) return { errors: fieldErrors(dd.error), error: "Please fix the highlighted fields." };
    const details = parseDetails(formData);
    if (details.error) return { errors: { details: details.error }, error: details.error };
    detailData = {
      ...dd.data,
      details: details.rows,
      detailsText: detailsToText(details.rows),
      blouseIncluded: formData.get("blouseIncluded") === "on",
    };
  }
  const opts = parseOptions(formData.get("options"));
  if (opts.error) return { error: opts.error };
  const badges = parseBadges(formData);
  if (badges.error) return { error: badges.error };

  const data = {
    ...d,
    ...detailData,
    ...(opts.options ? { options: opts.options } : {}),
    ...(badges.value !== undefined ? { trustBadges: badges.value } : {}),
    sku: d.sku || undefined, // empty: keep the current code, or create one for a new product
    slug: slugify(d.slug || d.name),
    featured: formData.get("featured") === "on",
  };
  const files = (formData.getAll("images") as File[]).filter((f) => f && f.size > 0);
  if (files.length > 15) return { error: "Please add up to 15 photos at a time." };
  const sized = parseSizes(formData);
  if (sized.error) return { error: sized.error };

  let id = productId;
  try {
    if (id) {
      const { categoryId, ...rest } = data;
      await db.product.update({ where: { id }, data: { ...rest, category: categoryId ? { connect: { id: categoryId } } : { disconnect: true } } });
      const count = await db.productImage.count({ where: { productId: id } });
      await uploadImages(id, files, count);
    } else {
      const { categoryId, ...rest } = data;
      // A code the form filled in by itself may have been taken meanwhile (two people adding at once): make a fresh one.
      const auto = !data.sku || formData.get("skuAuto") === "1";
      let sku = data.sku ?? (await nextSku(categoryId));
      for (let tries = 0; ; tries++) {
        try {
          const created = await db.product.create({
            data: {
              ...(rest as Omit<Prisma.ProductCreateInput, "sku">),
              sku,
              ...(categoryId ? { category: { connect: { id: categoryId } } } : {}),
            },
          });
          id = created.id;
          break;
        } catch (e) {
          const skuTaken = e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" && clashOn(e, "sku");
          if (!auto || !skuTaken || tries >= 4) throw e;
          sku = await nextSku(categoryId);
        }
      }
      await uploadImages(id, files, 0);
    }
    if (sized.sizes) await saveSizes(id, sized.sizes, formData);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return {
        errors: clashOn(e, "sku")
          ? { sku: "This stock code is already used by another product. Change it, or press New code." }
          : { slug: "This web address is already used." },
      };
    }
    if (e instanceof Error && e.message.includes("image")) return { error: e.message };
    throw e;
  }

  await saveColourLinks(id, formData.getAll("colourLinks").map(String));
  if (formData.has("homeSectionsShown")) await saveHomeSections(id, formData.getAll("homeSections").map(String));

  refreshCatalog();
  revalidatePath("/admin/products");
  revalidatePath("/admin/stock");
  revalidatePath(`/admin/products/${id}`);
  if (!productId) redirect(`/admin/products/${id}?created=1`);
  return { saved: true };
}

export async function deleteProductImage(imageId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const img = await db.productImage.delete({ where: { id: imageId } });
  await deleteMedia(img.url);
  refreshCatalog();
  revalidatePath(`/admin/products/${img.productId}`);
}

/** Move an image to the front so it becomes the main product photo. */
export async function makeCoverImage(imageId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const img = await db.productImage.findUniqueOrThrow({ where: { id: imageId } });
  const all = await db.productImage.findMany({ where: { productId: img.productId }, orderBy: { sortOrder: "asc" } });
  const ordered = [img, ...all.filter((i) => i.id !== img.id)];
  await db.$transaction(ordered.map((i, idx) => db.productImage.update({ where: { id: i.id }, data: { sortOrder: idx } })));
  refreshCatalog();
  revalidatePath(`/admin/products/${img.productId}`);
}

/**
 * Deletes products. A product that has orders is kept for the order history but marked deleted:
 * it leaves the website, the product lists, the stock totals, homepage sections and colour groups.
 */
async function removeProducts(ids: string[]) {
  const products = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true, colourGroup: true, _count: { select: { orderItems: true } } } });
  const found = products.map((p) => p.id);
  if (found.length === 0) return 0;

  const sections = await db.homeSection.findMany({ where: { productIds: { hasSome: found } }, select: { id: true, productIds: true } });
  for (const s of sections) await db.homeSection.update({ where: { id: s.id }, data: { productIds: s.productIds.filter((id) => !found.includes(id)) } });

  const keep = products.filter((p) => p._count.orderItems > 0).map((p) => p.id);
  const remove = products.filter((p) => p._count.orderItems === 0).map((p) => p.id);
  if (keep.length) {
    await db.product.updateMany({ where: { id: { in: keep } }, data: { status: "ARCHIVED", stock: 0, colourGroup: null, featured: false } });
    await db.productSize.updateMany({ where: { productId: { in: keep } }, data: { stock: 0 } });
  }
  if (remove.length) {
    const images = [
      ...(await db.productImage.findMany({ where: { productId: { in: remove } }, select: { url: true } })),
      ...(await db.productSize.findMany({ where: { productId: { in: remove }, image: { not: null } }, select: { image: true } })).map((z) => ({
        url: z.image!,
      })),
    ];
    await db.product.deleteMany({ where: { id: { in: remove } } });
    await Promise.all(images.map((i) => deleteMedia(i.url).catch(() => undefined)));
  }
  await db.$transaction((tx) =>
    dropLonelyGroups(
      tx,
      products.map((p) => p.colourGroup),
    ),
  );

  refreshCatalog();
  revalidatePath("/admin/products");
  revalidatePath("/admin/stock");
  revalidatePath("/admin");
  return found.length;
}

export async function deleteProduct(productId: string) {
  await requireAdmin(["OWNER"]);
  await removeProducts([productId]);
  redirect("/admin/products");
}

export type BulkState = { ok?: string; error?: string };

/** Deletes every ticked product in Admin → Products. */
export async function deleteSelectedProducts(_prev: BulkState, formData: FormData): Promise<BulkState> {
  await requireAdmin(["OWNER"]);
  const ids = [...new Set(formData.getAll("ids").map(String))].slice(0, 500);
  if (ids.length === 0) return { error: "Tick the products to delete first." };
  const n = await removeProducts(ids);
  return { ok: `${n} product${n === 1 ? "" : "s"} deleted.` };
}

/** Active / Sold out / Hidden, changed straight from the products list. */
export async function setProductStatus(productId: string, status: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const s = z.enum(["ACTIVE", "SOLD_OUT", "DRAFT"]).safeParse(status);
  if (!s.success) return;
  await db.product.updateMany({ where: { id: productId, status: { not: "ARCHIVED" } }, data: { status: s.data } });
  refreshCatalog();
  revalidatePath("/admin/products");
  revalidatePath("/admin/stock");
}

export type StockState = { ok?: boolean; error?: string };

/** Sets the number of pieces in stock (Admin → Stock management). */
export async function setStock(productId: string, _prev: StockState, formData: FormData): Promise<StockState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const n = z.coerce.number().int().min(0).max(100000).safeParse(formData.get("stock"));
  if (!n.success) return { error: "Enter 0 or more." };
  // Products with sizes keep their stock per size (see setSizeStock)
  if (await db.productSize.count({ where: { productId } })) return { error: "This product has sizes. Change the stock of each size." };
  await db.product.updateMany({ where: { id: productId, status: { not: "ARCHIVED" } }, data: { stock: n.data } });
  refreshCatalog();
  revalidatePath("/admin/stock");
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  return { ok: true };
}

/** Sets the stock of one size; the product's stock becomes the total of its sizes. */
export async function setSizeStock(sizeId: string, _prev: StockState, formData: FormData): Promise<StockState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const n = z.coerce.number().int().min(0).max(100000).safeParse(formData.get("stock"));
  if (!n.success) return { error: "Enter 0 or more." };
  const done = await db.$transaction(async (tx) => {
    const size = await tx.productSize.findUnique({ where: { id: sizeId }, select: { productId: true, product: { select: { status: true } } } });
    if (!size || size.product.status === "ARCHIVED") return false;
    await tx.productSize.update({ where: { id: sizeId }, data: { stock: n.data } });
    const total = await tx.productSize.aggregate({ where: { productId: size.productId }, _sum: { stock: true } });
    await tx.product.update({ where: { id: size.productId }, data: { stock: total._sum.stock ?? 0 } });
    return true;
  });
  if (!done) return { error: "This size no longer exists." };
  refreshCatalog();
  revalidatePath("/admin/stock");
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  return { ok: true };
}
