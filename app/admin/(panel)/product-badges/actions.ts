"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";
import { badgesSchema } from "@/lib/pages";

type State = { ok?: boolean; error?: string };

/** Save the badges box shown on every product page. An empty list hides it. */
export async function saveProductBadges(_prev: State, fd: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  let items: unknown;
  try {
    items = JSON.parse(String(fd.get("items") ?? "[]"));
  } catch {
    return { error: "Something went wrong. Please reload the page and try again." };
  }
  const parsed = badgesSchema.safeParse({ items });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.pageContent.upsert({
    where: { slug: "product-badges" },
    create: { slug: "product-badges", data: parsed.data },
    update: { data: parsed.data },
  });
  refreshCatalog();
  revalidatePath("/admin/product-badges");
  return { ok: true };
}
