"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";

type State = { ok?: boolean; error?: string };

const commonSeoSchema = z.object({
  heading: z.string().trim().max(120, "Keep the heading under 120 letters."),
  text: z.string().trim().max(5000, "Keep the text under 5,000 letters."),
  keywords: z
    .string()
    // one per line or comma-separated → "a, b, c" with repeats removed
    .transform((v) => [
      ...new Map(
        v
          .split(/[,\n]/)
          .map((k) => k.trim().replace(/\s+/g, " "))
          .filter(Boolean)
          .map((k) => [k.toLowerCase(), k]),
      ).values(),
    ])
    .refine((list) => list.length <= 60, "Please keep it to 60 keywords or fewer.")
    .refine((list) => list.every((k) => k.length <= 60), "Each keyword can be up to 60 letters.")
    .transform((list) => list.join(", ")),
});

/** One SEO text and keyword list for every product page (Admin → Website edit → SEO). */
export async function saveCommonSeo(_prev: State, fd: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = commonSeoSchema.safeParse({
    heading: String(fd.get("heading") ?? ""),
    text: String(fd.get("text") ?? ""),
    keywords: String(fd.get("keywords") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.pageContent.upsert({ where: { slug: "seo-common" }, create: { slug: "seo-common", data: parsed.data }, update: { data: parsed.data } });
  refreshCatalog();
  revalidatePath("/admin/seo");
  return { ok: true };
}
