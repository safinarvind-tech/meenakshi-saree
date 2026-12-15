"use server";

import { revalidatePath } from "next/cache";
import { refreshCatalog } from "@/lib/catalog-cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { rupeesToPaise, slugify } from "@/lib/format";
import { Prisma } from "@/generated/prisma/client";

type State = { ok?: boolean; error?: string };

// ───── Categories ─────

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is too short.").max(60),
  slug: z.string().trim().max(60).optional(),
  description: optional(300),
  menuLabel: optional(30),
  parentId: optional(40),
});

/** Checkboxes only count when the form shows them (the quick "add sub-category" form doesn't). */
function readFlags(formData: FormData) {
  if (formData.get("flags") !== "1") return {};
  return {
    visible: formData.get("visible") === "on",
    showInMenu: formData.get("showInMenu") === "on",
    showOnHome: formData.get("showOnHome") === "on",
  };
}

function categoriesChanged() {
  refreshCatalog();
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
}

export async function saveCategory(categoryId: string | null, _prev: State, formData: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { parentId, ...rest } = parsed.data;
  const data = { ...rest, parentId, slug: slugify(rest.slug || rest.name), ...readFlags(formData) };

  // Only two levels: a sub-category's parent must be a main category, and a category with
  // sub-categories of its own can't be moved under another one.
  if (parentId) {
    if (parentId === categoryId) return { error: "A category can't be inside itself." };
    const parent = await db.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
    if (!parent) return { error: "That main category no longer exists. Reload the page." };
    if (parent.parentId) return { error: "Sub-categories can only go inside a main category." };
    if (categoryId && (await db.category.count({ where: { parentId: categoryId } })) > 0) {
      return { error: "This category has its own sub-categories, so it has to stay a main category." };
    }
  }
  try {
    if (categoryId) {
      await db.category.update({ where: { id: categoryId }, data });
    } else {
      // New categories go to the end of their list
      const last = await db.category.findFirst({ where: { parentId }, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
      await db.category.create({ data: { ...data, sortOrder: (last?.sortOrder ?? -1) + 1 } });
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "A category with this web address already exists. Change the name or the web address." };
    }
    throw e;
  }
  categoriesChanged();
  return { ok: true };
}

/** Moves a category one place up or down among its siblings. */
export async function moveCategory(categoryId: string, direction: "up" | "down") {
  await requireAdmin(["OWNER", "MANAGER"]);
  const me = await db.category.findUnique({ where: { id: categoryId }, select: { parentId: true } });
  if (!me) return;
  const siblings = await db.category.findMany({
    where: { parentId: me.parentId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true },
  });
  const i = siblings.findIndex((s) => s.id === categoryId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= siblings.length) return;
  [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
  await db.$transaction(siblings.map((s, sortOrder) => db.category.update({ where: { id: s.id }, data: { sortOrder } })));
  categoriesChanged();
}

export async function deleteCategory(categoryId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  // A main category is only deleted once its sub-categories are gone (the page hides the button until then)
  if ((await db.category.count({ where: { parentId: categoryId } })) > 0) return;
  await db.category.delete({ where: { id: categoryId } }); // products keep existing, with no category
  categoriesChanged();
}

// ───── Coupons ─────

const couponSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Use 3–30 letters, numbers, - or _."),
    type: z.enum(["PERCENT", "FLAT"]),
    value: z.string().trim().min(1, "Enter a value."),
    minOrder: z.string().trim().default("0"),
    maxUses: z.string().trim().transform((v) => (v ? Number(v) : null)),
    expiresAt: z.string().trim().transform((v) => (v ? new Date(`${v}T23:59:59+05:30`) : null)),
  })
  .transform((d) => ({
    ...d,
    value: d.type === "PERCENT" ? Number(d.value) : rupeesToPaise(d.value),
    minOrder: rupeesToPaise(d.minOrder || "0"),
  }));

export async function createCoupon(_prev: State, formData: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = couponSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!Number.isFinite(d.value) || d.value <= 0 || (d.type === "PERCENT" && d.value > 90)) {
    return { error: d.type === "PERCENT" ? "Percentage must be between 1 and 90." : "Enter a valid amount." };
  }
  if (d.maxUses != null && (!Number.isInteger(d.maxUses) || d.maxUses < 1)) return { error: "Max uses must be a whole number." };
  try {
    await db.coupon.create({ data: d });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "This coupon code already exists." };
    throw e;
  }
  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function toggleCoupon(couponId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const c = await db.coupon.findUniqueOrThrow({ where: { id: couponId } });
  await db.coupon.update({ where: { id: couponId }, data: { active: !c.active } });
  revalidatePath("/admin/coupons");
}

// ───── Video-call bookings ─────

export async function setBookingStatus(bookingId: string, status: "CONFIRMED" | "COMPLETED" | "CANCELLED") {
  await requireAdmin();
  await db.videoCallBooking.update({ where: { id: bookingId }, data: { status } });
  revalidatePath("/admin/bookings");
}
