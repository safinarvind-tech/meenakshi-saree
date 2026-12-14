"use server";

import { revalidatePath } from "next/cache";
import { refreshCatalog } from "@/lib/catalog-cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteMedia, saveProductImage } from "@/lib/storage";

export type BannerState = { ok?: boolean; error?: string };

const text = (max: number) => z.string().trim().max(max, `Please keep the text under ${max} characters.`).transform((v) => v || null);

const bannerSchema = z.object({
  kind: z.enum(["PHOTO", "AD"]),
  title: z.string().trim().min(2, "Enter a title.").max(80, "Please keep the title under 80 characters."),
  subtitle: text(200),
  buttonText: text(30),
  // Only pages on this site or https links (never javascript: or //other-site)
  link: z
    .string()
    .trim()
    .max(300)
    .regex(/^(\/(?![/\\])|https:\/\/)\S*$/, "The link must start with / (a page on this site) or https://"),
});

const picked = (v: FormDataEntryValue | null) => (v instanceof File && v.size > 0 ? v : null);

export async function saveBanner(bannerId: string | null, _prev: BannerState, formData: FormData): Promise<BannerState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = bannerSchema.safeParse({
    kind: formData.get("kind"),
    title: formData.get("title"),
    subtitle: formData.get("subtitle") ?? "",
    buttonText: formData.get("buttonText") ?? "",
    link: formData.get("link") || "/shop",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const old = bannerId ? await db.banner.findUnique({ where: { id: bannerId } }) : null;
  if (bannerId && !old) return { error: "This banner was already deleted." };
  const desktop = picked(formData.get("image"));
  const phone = picked(formData.get("phoneImage"));
  if (!old && !desktop) return { error: "Choose a banner photo." };

  const uploaded: string[] = [];
  try {
    const image = desktop ? await saveProductImage(desktop) : old!.image;
    if (desktop) uploaded.push(image);
    const phoneImage = phone ? await saveProductImage(phone) : formData.get("removePhone") === "on" ? null : (old?.phoneImage ?? null);
    if (phone) uploaded.push(phoneImage!);

    const data = { ...parsed.data, image, phoneImage };
    if (old) await db.banner.update({ where: { id: old.id }, data });
    else await db.banner.create({ data });

    if (old && old.image !== image) await deleteMedia(old.image);
    if (old?.phoneImage && old.phoneImage !== phoneImage) await deleteMedia(old.phoneImage);
  } catch (e) {
    await Promise.all(uploaded.map(deleteMedia));
    console.error("saveBanner failed", e);
    return { error: e instanceof Error && /image/i.test(e.message) ? e.message : "The banner could not be saved. Please try again." };
  }
  refreshCatalog();
  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: true };
}

/** Show this banner on the homepage (and hide the one shown before). */
export async function showBanner(bannerId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  await db.$transaction([
    db.banner.updateMany({ where: { active: true }, data: { active: false } }),
    db.banner.updateMany({ where: { id: bannerId }, data: { active: true } }),
  ]);
  refreshCatalog();
  revalidatePath("/admin/banners");
  revalidatePath("/");
}

export async function hideBanner(bannerId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  await db.banner.updateMany({ where: { id: bannerId }, data: { active: false } });
  refreshCatalog();
  revalidatePath("/admin/banners");
  revalidatePath("/");
}

export async function deleteBanner(bannerId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const b = await db.banner.findUnique({ where: { id: bannerId } });
  if (!b) return;
  await db.banner.delete({ where: { id: bannerId } });
  await deleteMedia(b.image);
  if (b.phoneImage) await deleteMedia(b.phoneImage);
  refreshCatalog();
  revalidatePath("/admin/banners");
  revalidatePath("/");
}
