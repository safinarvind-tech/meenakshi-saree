"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";

type State = { ok?: boolean; error?: string };

const mobile = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
    .refine((v) => /^[6-9]\d{9}$/.test(v), `${label}: enter a 10-digit mobile number.`);

/** Empty, or an https link to that site (so a typo can't send customers somewhere else). */
const social = (label: string, host: RegExp) =>
  z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || (/^https:\/\/\S+$/.test(v) && host.test(new URL(v).hostname)), `${label}: paste the full link, starting with https://`);

const schema = z.object({
  address: z.string().trim().min(10, "Enter the store address.").max(300),
  phone: mobile("Phone"),
  whatsapp: mobile("WhatsApp"),
  instagramUrl: social("Instagram", /(^|\.)instagram\.com$/),
  facebookUrl: social("Facebook", /(^|\.)(facebook\.com|fb\.com)$/),
  youtubeUrl: social("YouTube", /(^|\.)(youtube\.com|youtu\.be)$/),
  upiId: z
    .string()
    .trim()
    .max(100)
    .refine((v) => v === "" || /^[\w.-]{2,}@[a-zA-Z][a-zA-Z0-9]{1,}$/.test(v), "UPI ID: enter it like shopname@okhdfcbank, or leave it empty."),
  // A tick box: sent as "on" when ticked, missing when not
  codEnabled: z.literal("on").optional().transform((v) => v === "on"),
});

export async function saveStoreDetails(_prev: State, formData: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.storeSettings.upsert({ where: { id: "store" }, create: { id: "store", ...parsed.data }, update: parsed.data });
  refreshCatalog();
  revalidatePath("/admin/store");
  return { ok: true };
}
