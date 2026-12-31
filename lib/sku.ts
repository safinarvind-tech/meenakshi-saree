import { db } from "@/lib/db";

/** Short letters for a category name: "Soft Silk" → SS, "Kanjivaram" → KAN, "Semi Tusser Silk" → STS. */
export function skuPrefix(categoryName?: string | null) {
  const words = (categoryName ?? "")
    .toUpperCase()
    .replace(/[^A-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 3);
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("");
}

/**
 * Next free stock code for a category, e.g. SM-KAN-007 (one more than the highest code with those letters).
 * With no category it gives SM-0016 style codes. Always checks the code is not already used.
 */
export async function nextSku(categoryId?: string | null) {
  const category = categoryId ? await db.category.findUnique({ where: { id: categoryId }, select: { name: true } }) : null;
  const prefix = skuPrefix(category?.name);
  const start = prefix ? `SM-${prefix}-` : "SM-";
  const width = prefix ? 3 : 4;
  const pattern = new RegExp(`^${start}(\\d+)$`, "i");

  const used = await db.product.findMany({ where: { sku: { startsWith: start, mode: "insensitive" } }, select: { sku: true } });
  let n = used.reduce((max, p) => Math.max(max, Number(pattern.exec(p.sku)?.[1] ?? 0)), 0) + 1;
  for (;;) {
    const sku = `${start}${String(n).padStart(width, "0")}`;
    if (!(await db.product.findFirst({ where: { sku: { equals: sku, mode: "insensitive" } }, select: { id: true } }))) return sku;
    n++;
  }
}
