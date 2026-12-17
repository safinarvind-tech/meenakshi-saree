"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";

type State = { ok?: boolean; error?: string };

const seoSchema = z.object({
  seoTitle: z.string().trim().max(150, "Keep the Google title under 150 letters.").transform((v) => v || null),
  seoDescription: z.string().trim().max(300, "Keep the Google description under 300 letters.").transform((v) => v || null),
  seoKeywords: z
    .string()
    .default("")
    // one per line or comma-separated → "a, b, c" with repeats removed
    .transform((v) => [...new Map(v.split(/[,\n]/).map((k) => k.trim().replace(/\s+/g, " ")).filter(Boolean).map((k) => [k.toLowerCase(), k])).values()])
    .refine((list) => list.length <= 30, "Please keep it to 30 keywords or fewer.")
    .refine((list) => list.every((k) => k.length <= 60), "Each keyword can be up to 60 letters.")
    .transform((list) => list.join(", ")),
});

export async function saveProductSeo(productId: string, _prev: State, fd: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = seoSchema.safeParse({
    seoTitle: String(fd.get("seoTitle") ?? ""),
    seoDescription: String(fd.get("seoDescription") ?? ""),
    seoKeywords: String(fd.get("seoKeywords") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const p = await db.product.update({ where: { id: productId }, data: parsed.data, select: { slug: true } });
  refreshCatalog();
  revalidatePath("/admin/seo");
  revalidatePath(`/product/${p.slug}`);
  return { ok: true };
}
