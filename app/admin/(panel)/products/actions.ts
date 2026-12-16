"use server";

import { revalidatePath } from "next/cache";
import { refreshCatalog } from "@/lib/catalog-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { rupeesToPaise, slugify } from "@/lib/format";
import { deleteMedia, saveProductImage } from "@/lib/storage";
import { Prisma } from "@/generated/prisma/client";
import { detailsToText, MAX_DETAIL_ROWS, type DetailRow } from "@/lib/product-details";

export type ProductFormState = { error?: string; errors?: Record<string, string>; saved?: boolean };

const optionalText = z.string().trim().max(200).transform((v) => v || null);
const money = z
  .string()
  .trim()
  .regex(/^[\d,]+(\.\d{1,2})?$/, "Enter an amount in rupees, e.g. 28500")
  .transform((v) => rupeesToPaise(v));

const productSchema = z.object({
  name: z.string().trim().min(3, "Name is too short.").max(150),
  slug: z.string().trim().max(160).optional(),
  sku: z.string().trim().max(40).regex(/^[A-Za-z0-9_\-]*$/, "Use only letters, numbers, - and _.").default(""),
  categoryId: z.string().trim().transform((v) => v || null),
  price: money,
  compareAtPrice: z.union([z.literal(""), money]).transform((v) => (v === "" ? null : v)),
  stock: z.coerce.number().int().min(0, "Stock can't be negative.").max(100000),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  badge: optionalText,
  description: z.string().trim().max(5000).default(""),
  colour: optionalText,
  colourHex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).or(z.literal("")).transform((v) => v || null),
  occasion: optionalText,
  lengthMetres: z.coerce.number().min(1).max(12),
  seoTitle: optionalText,
  seoDescription: z.string().trim().max(300).transform((v) => v || null),
  seoKeywords: z
    .string()
    .default("")
    // one per line or comma-separated → "a, b, c" with duplicates removed
    .transform((v) => [...new Map(v.split(/[,\n]/).map((k) => k.trim().replace(/\s+/g, " ")).filter(Boolean).map((k) => [k.toLowerCase(), k])).values()])
    .refine((list) => list.length <= 30, "Please keep it to 30 keywords or fewer.")
    .refine((list) => list.every((k) => k.length <= 60), "Each keyword can be up to 60 letters.")
    .transform((list) => list.join(", ")),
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

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/** Next free code like SM-0016, used when the SKU is left empty. */
async function nextSku() {
  let n = (await db.product.count()) + 1;
  for (;;) {
    const sku = `SM-${String(n).padStart(4, "0")}`;
    if (!(await db.product.findUnique({ where: { sku }, select: { id: true } }))) return sku;
    n++;
  }
}

async function uploadImages(productId: string, files: File[], startOrder: number) {
  const real = files.filter((f) => f && f.size > 0);
  for (const [i, file] of real.entries()) {
    const url = await saveProductImage(file);
    await db.productImage.create({ data: { productId, url, sortOrder: startOrder + i } });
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
  const details = parseDetails(formData);
  if (details.error) return { errors: { details: details.error }, error: details.error };
  const data = {
    ...d,
    details: details.rows,
    detailsText: detailsToText(details.rows),
    sku: d.sku || undefined, // empty: keep the current code, or create one for a new saree
    slug: slugify(d.slug || d.name),
    blouseIncluded: formData.get("blouseIncluded") === "on",
    featured: formData.get("featured") === "on",
  };
  const files = (formData.getAll("images") as File[]).filter((f) => f && f.size > 0);
  if (files.length > 15) return { error: "Please add up to 15 photos at a time." };

  let id = productId;
  try {
    if (id) {
      await db.product.update({ where: { id }, data });
      const count = await db.productImage.count({ where: { productId: id } });
      await uploadImages(id, files, count);
    } else {
      const created = await db.product.create({ data: { ...data, sku: data.sku ?? (await nextSku()) } });
      id = created.id;
      await uploadImages(id, files, 0);
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const target = String(e.meta?.target ?? "");
      return { errors: target.includes("sku") ? { sku: "This SKU is already used." } : { slug: "This URL slug is already used." } };
    }
    if (e instanceof Error && e.message.includes("image")) return { error: e.message };
    throw e;
  }

  refreshCatalog();
  revalidatePath("/admin/products");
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

export async function deleteProduct(productId: string) {
  await requireAdmin(["OWNER"]);
  const hasOrders = await db.orderItem.count({ where: { productId } });
  if (hasOrders > 0) {
    // Keep order history intact: archive instead of deleting.
    await db.product.update({ where: { id: productId }, data: { status: "ARCHIVED" } });
  } else {
    const images = await db.productImage.findMany({ where: { productId } });
    await db.product.delete({ where: { id: productId } });
    await Promise.all(images.map((i) => deleteMedia(i.url)));
  }
  refreshCatalog();
  revalidatePath("/admin/products");
  redirect("/admin/products");
}
