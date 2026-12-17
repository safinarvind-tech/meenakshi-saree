"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";

export type SectionState = { ok?: boolean; error?: string };

function changed() {
  refreshCatalog();
  revalidatePath("/admin/sections");
  revalidatePath("/");
}

const schema = z.object({
  eyebrow: z.string().trim().max(60, "Keep the small label under 60 letters."),
  title: z.string().trim().min(2, "Enter a heading.").max(100, "Keep the heading under 100 letters."),
  description: z.string().trim().max(300, "Keep the text under 300 letters."),
  source: z.enum(["PRODUCTS", "CATEGORY", "PRICE"]),
  limit: z.coerce.number().pipe(z.union([z.literal(4), z.literal(8), z.literal(12)])),
});

export async function saveSection(sectionId: string | null, _prev: SectionState, fd: FormData): Promise<SectionState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = schema.safeParse({
    eyebrow: String(fd.get("eyebrow") ?? ""),
    title: String(fd.get("title") ?? ""),
    description: String(fd.get("description") ?? ""),
    source: fd.get("source"),
    limit: fd.get("limit") ?? 8,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  let categoryId: string | null = null;
  let maxPrice: number | null = null;
  let productIds: string[] = [];
  if (d.source === "CATEGORY") {
    const id = String(fd.get("categoryId") ?? "");
    if (!id || !(await db.category.findUnique({ where: { id }, select: { id: true } }))) return { error: "Choose a category." };
    categoryId = id;
  } else if (d.source === "PRICE") {
    const rupees = Number(String(fd.get("maxPrice") ?? "").replace(/[,\s₹]/g, ""));
    if (!Number.isInteger(rupees) || rupees < 1 || rupees > 10_000_000) return { error: "Enter the highest price in rupees, e.g. 5000." };
    maxPrice = rupees * 100;
  } else {
    const ids = [...new Set(fd.getAll("productIds").map(String).filter(Boolean))].slice(0, 24);
    if (!ids.length) return { error: "Tick at least one product to show." };
    const found = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true } });
    const ok = new Set(found.map((p) => p.id));
    productIds = ids.filter((id) => ok.has(id));
  }

  const data = { ...d, categoryId, maxPrice, productIds };
  if (sectionId) {
    await db.homeSection.update({ where: { id: sectionId }, data });
  } else {
    const last = await db.homeSection.aggregate({ _max: { sortOrder: true } });
    await db.homeSection.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  }
  changed();
  return { ok: true };
}

export async function toggleSection(sectionId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const s = await db.homeSection.findUnique({ where: { id: sectionId }, select: { visible: true } });
  if (!s) return;
  await db.homeSection.update({ where: { id: sectionId }, data: { visible: !s.visible } });
  changed();
}

export async function moveSection(sectionId: string, direction: "up" | "down") {
  await requireAdmin(["OWNER", "MANAGER"]);
  const all = await db.homeSection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((s) => s.id === sectionId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((s, sortOrder) => db.homeSection.update({ where: { id: s.id }, data: { sortOrder } })));
  changed();
}

export async function deleteSection(sectionId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  await db.homeSection.delete({ where: { id: sectionId } }).catch(() => null);
  changed();
}
