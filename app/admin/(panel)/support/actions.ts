"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";
import { isSupportKey, SUPPORT_PAGES, supportSchema } from "@/lib/pages";

type State = { ok?: boolean; error?: string };

function changed(path: string) {
  refreshCatalog();
  revalidatePath("/admin/support");
  revalidatePath(path);
}

export async function saveSupportPage(key: string, _prev: State, fd: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  if (!isSupportKey(key)) return { error: "Unknown page." };
  const parsed = supportSchema.safeParse({
    title: String(fd.get("title") ?? ""),
    intro: String(fd.get("intro") ?? ""),
    body: String(fd.get("body") ?? "").replace(/\r\n/g, "\n"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const slug = `support-${key}`;
  await db.pageContent.upsert({ where: { slug }, update: { data: parsed.data }, create: { slug, data: parsed.data } });
  changed(SUPPORT_PAGES[key].path);
  return { ok: true };
}

/** Puts back the text the site launched with. */
export async function resetSupportPage(key: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  if (!isSupportKey(key)) return;
  await db.pageContent.deleteMany({ where: { slug: `support-${key}` } });
  changed(SUPPORT_PAGES[key].path);
}
