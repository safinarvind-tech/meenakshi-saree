import { connection } from "next/server";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { CATALOG_TAG } from "@/lib/catalog";

/**
 * Shop contact details and social links (Admin → Store details).
 * Cached under the catalogue tag, so saving them in the admin updates the site straight away.
 */
export type StoreInfo = {
  address: string;
  phone: string;
  whatsapp: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  /** UPI ID for the "Pay by UPI app" button on WhatsApp orders; empty hides it. */
  upiId: string;
  /** Whether Cash on Delivery is offered at checkout. */
  codEnabled: boolean;
};

/** Used before the admin has saved anything, and if the database can't be reached. */
export const STORE_DEFAULTS: StoreInfo = {
  address: "Shop No.5, 7, Ramakrishna Mutt Rd, Venkatesa Agraharam, Mylapore, Chennai, Tamil Nadu 600004",
  phone: "9500108280",
  whatsapp: "9500108280",
  instagramUrl: "https://www.instagram.com/srimeenakshisilkhouse/",
  facebookUrl: "",
  youtubeUrl: "",
  upiId: "",
  codEnabled: true,
};

export async function getStoreInfo(): Promise<StoreInfo> {
  await connection();
  try {
    return await cachedStoreInfo();
  } catch {
    return STORE_DEFAULTS;
  }
}
async function cachedStoreInfo(): Promise<StoreInfo> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const row = await db.storeSettings.findUnique({ where: { id: "store" } });
  if (!row) return STORE_DEFAULTS;
  const { address, phone, whatsapp, instagramUrl, facebookUrl, youtubeUrl, upiId, codEnabled } = row;
  return {
    address: address || STORE_DEFAULTS.address,
    phone: phone || STORE_DEFAULTS.phone,
    whatsapp: whatsapp || phone || STORE_DEFAULTS.whatsapp,
    instagramUrl,
    facebookUrl,
    youtubeUrl,
    upiId,
    codEnabled,
  };
}

/** 10-digit Indian number → +91 for links. */
const intl = (n: string) => {
  const digits = n.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

export const telHref = (phone: string) => `tel:+${intl(phone)}`;
export const whatsappHref = (number: string, text?: string) =>
  `https://wa.me/${intl(number)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
/** Opens GPay / PhonePe / Paytm on a phone with the amount (rupees) and order number filled in. */
export const upiHref = (upiId: string, amountRupees: number, note: string) =>
  `upi://pay?${new URLSearchParams({ pa: upiId, pn: "Sri Meenakshi Silk House", am: amountRupees.toFixed(2), cu: "INR", tn: note }).toString()}`;
export const mapsHref = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Sri Meenakshi Silk House, ${address}`)}`;
/** 9500108280 → 95001 08280 */
export const prettyPhone = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : phone;
};

export type Story = { id: string; name: string; quote: string; detail: string; photo: string | null };

/** Customer stories switched on in Admin → Customer stories, in the admin's order. */
export async function getTestimonials(): Promise<Story[]> {
  await connection();
  return cachedTestimonials();
}
async function cachedTestimonials(): Promise<Story[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return db.testimonial.findMany({
    where: { visible: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: 20,
    select: { id: true, name: true, quote: true, detail: true, photo: true },
  });
}
