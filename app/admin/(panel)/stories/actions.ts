"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";
import { deleteMedia, saveProductImage } from "@/lib/storage";

export type StoryState = { ok?: boolean; error?: string };

const storySchema = z.object({
  name: z.string().trim().min(2, "Enter the customer's name.").max(60, "Please keep the name under 60 characters."),
  quote: z.string().trim().min(5, "Enter what the customer said.").max(400, "Please keep the words under 400 characters."),
  detail: z.string().trim().max(80, "Please keep this under 80 characters.").default(""),
});

const picked = (v: FormDataEntryValue | null) => (v instanceof File && v.size > 0 ? v : null);

function changed() {
  refreshCatalog();
  revalidatePath("/admin/stories");
  revalidatePath("/");
}

export async function saveStory(storyId: string | null, _prev: StoryState, formData: FormData): Promise<StoryState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = storySchema.safeParse({ name: formData.get("name"), quote: formData.get("quote"), detail: formData.get("detail") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const old = storyId ? await db.testimonial.findUnique({ where: { id: storyId } }) : null;
  if (storyId && !old) return { error: "This story was already deleted." };

  const file = picked(formData.get("photo"));
  let uploaded: string | null = null;
  try {
    if (file) uploaded = await saveProductImage(file);
    const photo = uploaded ?? (formData.get("removePhoto") === "on" ? null : (old?.photo ?? null));
    if (old) {
      await db.testimonial.update({ where: { id: old.id }, data: { ...parsed.data, photo } });
      if (old.photo && old.photo !== photo) await deleteMedia(old.photo);
    } else {
      const first = await db.testimonial.findFirst({ orderBy: { sortOrder: "asc" }, select: { sortOrder: true } });
      await db.testimonial.create({ data: { ...parsed.data, photo, sortOrder: (first?.sortOrder ?? 1) - 1 } });
    }
  } catch (e) {
    if (uploaded) await deleteMedia(uploaded);
    console.error("saveStory failed", e);
    return { error: e instanceof Error && /image/i.test(e.message) ? e.message : "The story could not be saved. Please try again." };
  }
  changed();
  return { ok: true };
}

export async function toggleStory(storyId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const s = await db.testimonial.findUnique({ where: { id: storyId }, select: { visible: true } });
  if (!s) return;
  await db.testimonial.update({ where: { id: storyId }, data: { visible: !s.visible } });
  changed();
}

export async function moveStory(storyId: string, direction: "up" | "down") {
  await requireAdmin(["OWNER", "MANAGER"]);
  const all = await db.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], select: { id: true } });
  const i = all.findIndex((s) => s.id === storyId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((s, sortOrder) => db.testimonial.update({ where: { id: s.id }, data: { sortOrder } })));
  changed();
}

export async function deleteStory(storyId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const s = await db.testimonial.findUnique({ where: { id: storyId } });
  if (!s) return;
  await db.testimonial.delete({ where: { id: storyId } });
  if (s.photo) await deleteMedia(s.photo);
  changed();
}
