"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";
import { deleteMedia, saveProductImage } from "@/lib/storage";
import { STORE_PAGE_DEFAULT, STORY_DEFAULT, storeSchema, storySchema, type StoreContent, type StoryContent } from "@/lib/pages";

export type PageState = { ok?: boolean; error?: string };

const picked = (v: FormDataEntryValue | null) => (v instanceof File && v.size > 0 ? v : null);

function readJson(formData: FormData) {
  try {
    return JSON.parse(String(formData.get("data") ?? "null"));
  } catch {
    return null;
  }
}

async function current<T>(slug: string, schema: { safeParse: (d: unknown) => { success: boolean; data?: T } }, fallback: T): Promise<T> {
  const row = await db.pageContent.findUnique({ where: { slug } });
  const parsed = row ? schema.safeParse(row.data) : null;
  return parsed?.success ? (parsed.data as T) : fallback;
}

async function save(slug: string, data: StoryContent | StoreContent, oldPhotos: (string | null)[], newPhotos: (string | null)[]) {
  await db.pageContent.upsert({ where: { slug }, create: { slug, data }, update: { data } });
  // Delete uploaded photos that are no longer used (built-in /brand photos are never deleted)
  const keep = new Set(newPhotos.filter(Boolean));
  await Promise.all(oldPhotos.filter((p): p is string => !!p && !keep.has(p)).map(deleteMedia));
  refreshCatalog();
  revalidatePath(`/admin/pages/${slug}`);
}

export async function saveStoryPage(_prev: PageState, formData: FormData): Promise<PageState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = storySchema.safeParse(readJson(formData));
  if (!parsed.success) return { error: "Some text is too long. Please shorten it and try again." };
  const d = parsed.data;
  if (!d.heading) return { error: "Enter the page heading." };
  if (d.profiles.some((p) => !p.name)) return { error: "Every family member needs a name." };
  if (new Set(d.profiles.map((p) => p.key)).size !== d.profiles.length) return { error: "Please reload the page and try again." };

  const old = await current("our-story", storySchema, STORY_DEFAULT);
  const known = new Set(old.profiles.map((p) => p.photo).filter(Boolean));
  const uploaded: string[] = [];
  try {
    for (const p of d.profiles) {
      const file = picked(formData.get(`photo-${p.key}`));
      if (file) {
        p.photo = await saveProductImage(file);
        uploaded.push(p.photo);
      } else if (p.photo && !known.has(p.photo)) {
        p.photo = null; // only photos already on the page, or newly uploaded ones
      }
      p.paragraphs = p.paragraphs.filter(Boolean);
    }
    d.milestones = d.milestones.filter((m) => m.year || m.text);
    await save("our-story", d, old.profiles.map((p) => p.photo), d.profiles.map((p) => p.photo));
  } catch (e) {
    await Promise.all(uploaded.map(deleteMedia));
    console.error("saveStoryPage failed", e);
    return { error: e instanceof Error && /image/i.test(e.message) ? e.message : "The page could not be saved. Please try again." };
  }
  revalidatePath("/our-story");
  return { ok: true };
}

export async function saveStorePage(_prev: PageState, formData: FormData): Promise<PageState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = storeSchema.safeParse(readJson(formData));
  if (!parsed.success) return { error: "Some text is too long. Please shorten it and try again." };
  const d = parsed.data;
  if (!d.heading) return { error: "Enter the page heading." };

  const old = await current("our-store", storeSchema, STORE_PAGE_DEFAULT);
  let uploaded: string | null = null;
  try {
    const file = picked(formData.get("photo"));
    if (file) d.photo = uploaded = await saveProductImage(file);
    else if (d.photo && d.photo !== old.photo) d.photo = old.photo;
    d.findItems = d.findItems.filter(Boolean);
    await save("our-store", d, [old.photo], [d.photo]);
  } catch (e) {
    if (uploaded) await deleteMedia(uploaded);
    console.error("saveStorePage failed", e);
    return { error: e instanceof Error && /image/i.test(e.message) ? e.message : "The page could not be saved. Please try again." };
  }
  revalidatePath("/our-store");
  return { ok: true };
}
