import { connection } from "next/server";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { CATALOG_TAG } from "@/lib/catalog";
import { NAME_FONT_KEYS } from "@/lib/name-font-keys";
import { BADGE_ICON_KEYS } from "@/lib/badge-icons";

/**
 * Editable page text for Our Story and Our Store (Admin → Pages).
 * The admin saves the whole page as JSON; anything missing or invalid falls back to the defaults below,
 * which are the texts the site launched with.
 */

const text = (max: number) => z.string().trim().max(max);
const photo = z.string().trim().max(500).nullable().default(null);

export const storySchema = z.object({
  eyebrow: text(80),
  heading: text(140),
  intro: text(800),
  milestones: z.array(z.object({ year: text(20), text: text(200) })).max(6),
  profiles: z
    .array(
      z.object({
        key: text(40),
        generation: text(80),
        name: text(60),
        headline: text(160),
        role: text(140),
        photo,
        photoAlt: text(200),
        paragraphs: z.array(text(2000)).max(8),
        quote: text(400),
      }),
    )
    .max(8),
  ctaEyebrow: text(60),
  ctaHeading: text(160),
  ctaText: text(400),
  /** Font for the family names (Admin → Pages → Our story) */
  nameFont: z.enum(NAME_FONT_KEYS).default("cinzel"),
});
export type StoryContent = z.infer<typeof storySchema>;
export type StoryProfile = StoryContent["profiles"][number];

export const storeSchema = z.object({
  eyebrow: text(80),
  heading: text(120),
  intro: text(800),
  photo,
  photoAlt: text(200),
  findHeading: text(120),
  findItems: z.array(text(80)).max(15),
  callHeading: text(120),
  callText: text(400),
});
export type StoreContent = z.infer<typeof storeSchema>;

export const STORY_DEFAULT: StoryContent = {
  eyebrow: "Since 1972 · Mylapore, Chennai",
  heading: "Three generations, one family’s word",
  intro:
    "From a 300-square-foot shop to a spacious showroom in Mylapore, Sri Meenakshi Silk House has grown the same way for over fifty years: honest weaves, fair prices and personal care for every family who walks in.",
  milestones: [
    { year: "1972", text: "Kanagaraj opens a 300 sq ft shop in Mylapore, Chennai." },
    { year: "2003", text: "Velumani takes over and grows the store by word of mouth." },
    { year: "Today", text: "Four adjoining spaces, 1,500 sq ft, and now online too." },
  ],
  profiles: [
    {
      key: "kanagaraj",
      generation: "1st generation · 1972–2003",
      name: "Kanagaraj",
      headline: "Remembering Our Founder, Kanagaraj (1972)",
      role: "1st Generation Founder, Sri Meenakshi Silk House",
      photo: "/brand/family/kanagaraj.jpg",
      photoAlt: "Our late founder Kanagaraj in a white shirt, greeting with folded hands",
      paragraphs: [
        "In 1972, our late grandfather and founder, Kanagaraj, opened the doors of Sri Meenakshi Silk House in a small 300-square-foot shop in Mylapore, Chennai. He started with a straightforward belief that still guides us today: treat every customer with genuine respect, keep prices fair, and never compromise on the quality of silk.",
        "For more than thirty years, from 1972 until 2003, Kanagaraj stood behind that counter every day. There were no big advertisements or flashy promotions to bring people in, only honest weaves, reasonable margins, and personal care. He knew regular families by name, understood their wedding and festival traditions, and made sure every saree carried our family’s word.",
        "Even after his passing, Kanagaraj’s values remain the foundation of Sri Meenakshi Silk House. Every time a family walks into our Mylapore showroom and finds a saree they love, his spirit and hard work live on in the trust our customers place in us.",
      ],
      quote: "A business grows not on big advertisements, but on the honest word and lasting trust shared with every family.",
    },
    {
      key: "velumani",
      generation: "2nd generation · since 2003",
      name: "Velumani Kanagaraj",
      headline: "Carrying Forward My Late Father’s Legacy in Mylapore",
      role: "Managing Partner & 2nd Generation Leader, Sri Meenakshi Silk House",
      photo: "/brand/family/velumani.jpg",
      photoAlt: "Velumani in a white shirt, smiling and greeting with folded hands",
      paragraphs: [
        "Vanakkam! I am Velumani, and since 2003, I have had the privilege of running Sri Meenakshi Silk House after more than three decades of dedication by my late father, Kanagaraj. Stepping into his shoes came with a clear responsibility: protect the honesty and fairness he built while growing the store for families who kept returning year after year.",
        "With the enduring blessings and memory of my late father, alongside the support of loyal customers in Mylapore, we expanded step by step from a small space into four adjoining spaces totaling 1,500 square feet. That growth happened through word of mouth rather than paid ads because shoppers felt comfortable, respected, and confident in the value they received.",
        "Today, I personally oversee our collection across budgets, from simple everyday sarees starting around ₹150 to rich silk sarees up to ₹10,000, including pieces chosen for temple offerings and family celebrations. Whether you visit for a single festive saree or a full wedding occasion, I stand behind the quality and welcome you into a spacious showroom where your whole family can choose at ease.",
      ],
      quote: "Every step of our growth in Mylapore has been guided by my late father’s values and the faith of the families who walk through our doors.",
    },
    {
      key: "nandhini",
      generation: "3rd generation · today",
      name: "Nandhini Velumani",
      headline: "Honoring My Late Grandfather’s Roots as We Grow Online",
      role: "3rd Generation Leader & Digital Growth Lead, Sri Meenakshi Silk House",
      photo: null,
      photoAlt: "",
      paragraphs: [
        "Hello! I am Mrs. Nandhini, representing the third generation at Sri Meenakshi Silk House. Growing up with the memory and blessings of my late grandfather, Kanagaraj, and watching my father Velumani work tirelessly for our customers in Mylapore shaped how I see this business. To our family, a silk saree is more than fabric; it is part of a family’s memory and celebration.",
        "After completing my MBA and spending four years in a corporate career, I chose to return and work alongside my father in our family business. Being part of the shop floor lets me learn directly from decades of hands-on experience while helping families pick weaves that suit both timeless tradition and today’s occasions.",
        "I am also passionate about growing our online presence so more people can discover Sri Meenakshi Silk House beyond our neighborhood. My goal is to share clear, honest views of our collections online and reach a wider audience while keeping the warm, personal care our family has offered since 1972.",
      ],
      quote:
        "Carrying forward my late grandfather’s legacy means sharing our family’s honesty and silk collections with many more homes while keeping our personal touch intact.",
    },
  ],
  ctaEyebrow: "Visit us",
  ctaHeading: "Come and choose at ease, in Mylapore or from home",
  ctaText: "Walk into our showroom with your family, or book a video call and we will open the cupboards for you.",
  nameFont: "cinzel",
};

export const STORE_PAGE_DEFAULT: StoreContent = {
  eyebrow: "Since 1972 · Mylapore, Chennai",
  heading: "Come and see us",
  intro:
    "Our family has welcomed customers to the store for three generations. Take your time, hold the silk in daylight, and let us open the cupboards for you.",
  photo: "/brand/stack.jpg",
  photoAlt: "Folded silk sarees with gold zari borders at our store",
  findHeading: "What you will find",
  findItems: ["Silk sarees", "Kurtis", "Women's wear", "Men's wear", "Swamy gifting collections"],
  callHeading: "Can't come to Mylapore?",
  callText: "Book a video call and we will show you sarees live, in daylight, side by side, just as we would in the store.",
};

async function rawPage(slug: string): Promise<unknown> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const row = await db.pageContent.findUnique({ where: { slug } });
  return row?.data ?? null;
}

async function read<T>(slug: string, schema: z.ZodType<T>, fallback: T): Promise<T> {
  const data = await rawPage(slug).catch(() => null);
  if (data == null) return fallback;
  const parsed = schema.safeParse(data);
  return parsed.success ? parsed.data : fallback;
}

export async function getStoryContent() {
  await connection();
  return read("our-story", storySchema, STORY_DEFAULT);
}

export async function getStorePageContent() {
  await connection();
  return read("our-store", storeSchema, STORE_PAGE_DEFAULT);
}

export type FaqItem = { id: string; question: string; answer: string; linkLabel: string; linkHref: string };

export async function getFaqs(): Promise<FaqItem[]> {
  await connection();
  return cachedFaqs();
}
async function cachedFaqs(): Promise<FaqItem[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return db.faq.findMany({
    where: { visible: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, question: true, answer: true, linkLabel: true, linkHref: true },
  });
}

// ───── Customer support pages (Admin → Customer support) ─────

export const SUPPORT_PAGES = {
  contact: { path: "/contact", label: "Contact us" },
  shipping: { path: "/policies/shipping", label: "Shipping information" },
  returns: { path: "/policies/returns", label: "Returns & exchanges" },
  privacy: { path: "/policies/privacy", label: "Privacy policy" },
  terms: { path: "/policies/terms", label: "Terms of use" },
  "saree-care": { path: "/saree-care", label: "Saree care" },
} as const;
export type SupportKey = keyof typeof SUPPORT_PAGES;
export const isSupportKey = (k: string): k is SupportKey => Object.hasOwn(SUPPORT_PAGES, k);

export const supportSchema = z.object({
  title: text(100).min(2, "Enter a page title."),
  intro: text(400),
  body: text(20000),
});
export type SupportContent = z.infer<typeof supportSchema>;

/** The text the site launched with. The body uses the blog format: ## heading, - bullet, [link text](/page). */
export const SUPPORT_DEFAULTS: Record<SupportKey, SupportContent> = {
  contact: {
    title: "Contact us",
    intro: "We're happy to help you choose, track an order, or answer any question.",
    body: `## See sarees live
[Book a video call](/video-call) and we'll show you sarees in natural light.

## Questions
Many answers are on our [FAQ page](/faq).`,
  },
  shipping: {
    title: "Shipping policy",
    intro: "",
    body: `## Delivery within India
- Free insured shipping on orders above ₹5,000. A flat ₹150 fee applies below that.
- Orders are dispatched within 2 business days. Stitched blouses take 7–10 extra days.
- Delivery usually takes 3–7 business days depending on your location.
- You'll receive tracking details on WhatsApp and email once your order ships.

## Cash on Delivery
COD is available on orders up to ₹50,000. We call to confirm every COD order before dispatch.

## International shipping
Currently we ship within India only.`,
  },
  returns: {
    title: "Returns & exchanges",
    intro: "",
    body: `## Exchanges
You can request an exchange within 7 days of delivery if the saree is unused, unwashed and has all tags and the Silk Mark label intact.

## Not eligible
- Sarees with a stitched blouse, fall & pico done, or other customisation.
- Sarees bought on clearance sale.

## Damaged or wrong item
Please share an unboxing video within 48 hours of delivery and we'll arrange a free pickup and replacement or full refund.

## Refunds
Approved refunds are made to the original payment method within 5–7 business days of receiving the return.`,
  },
  privacy: {
    title: "Privacy policy",
    intro: "",
    body: `We respect your privacy and handle your personal data in line with India's Digital Personal Data Protection Act, 2023.

## What we collect
- Your name, mobile number, email and delivery address, to process and deliver orders.
- If you create an account, your password is stored scrambled (hashed). We can never read it.
- Payment details are handled by Razorpay. We never see or store your card or UPI details.

## How we use it
- To fulfil orders, send order updates, and provide customer support.
- To send offers only if you ask for them. You can stop them at any time.

## Sharing
We share your details only with our delivery and payment partners, as needed to complete your order. We never sell your data.

## Contact
For any privacy request, including deleting your data, call or WhatsApp us on 95001 08280, or visit our store in Mylapore.`,
  },
  terms: {
    title: "Terms of use",
    intro: "",
    body: `By using this website and placing an order, you agree to these terms.

## Products
Handwoven sarees may have slight variations in colour and weave. These are a mark of handcraft, not a defect. Colours may look slightly different on different screens.

## Pricing
All prices are in Indian Rupees and include GST. We reserve the right to correct pricing errors and cancel affected orders with a full refund.

## Orders
An order is confirmed once payment is received, or once a Cash on Delivery order is confirmed by phone.

## Business details
Sri Meenakshi Silk House, Shop No.5, 7, Ramakrishna Mutt Rd, Venkatesa Agraharam, Mylapore, Chennai, Tamil Nadu 600004.`,
  },
  "saree-care": {
    title: "Caring for your silk",
    intro: "A silk saree cared for well can be passed down for generations.",
    body: `## Cleaning
- Dry clean only for the first few washes. Never machine wash pure silk.
- Remove stains quickly by dabbing gently. Don't rub, especially on zari.
- Never use bleach or strong detergents.

## Storage
- Wrap each saree in a soft cotton or muslin cloth. Avoid plastic covers, as silk needs to breathe.
- Refold every two to three months along different lines to prevent permanent creases.
- Keep away from direct sunlight and damp places. Silica gel sachets help in humid weather.

## Ironing
- Iron on low heat from the reverse side, with a cotton cloth between the iron and the saree.
- Never spray water directly on silk; it can leave marks.

## Zari polishing
Over the years, zari may lose its shine. Contact us about our zari polishing service.`,
  },
};

export async function getSupportPage(key: SupportKey) {
  await connection();
  return read(`support-${key}`, supportSchema, SUPPORT_DEFAULTS[key]);
}

/**
 * One SEO text for every product (Admin → SEO). The text is shown under each product,
 * and the keywords go into each product page's search-engine tags.
 */
export const seoSchema = z.object({
  heading: text(120).default(""),
  text: text(5000).default(""),
  keywords: text(1000).default(""),
});
export type SeoContent = z.infer<typeof seoSchema>;
export const SEO_DEFAULT: SeoContent = { heading: "", text: "", keywords: "" };

export async function getCommonSeo() {
  await connection();
  return read("seo-common", seoSchema, SEO_DEFAULT);
}

export const keywordList = (keywords: string) =>
  keywords
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter(Boolean);

/**
 * The small badges box on every product page (Silk Mark, shipping, exchange, video call).
 * Edited in Admin → Website edit → Product badges. An empty list hides the box.
 */
const badgeLink = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//i.test(v), "A link must start with / (a page on this site) or https://");
export const badgesSchema = z.object({
  items: z
    .array(z.object({ icon: z.enum(BADGE_ICON_KEYS), text: text(60).min(1, "Each badge needs some text."), link: badgeLink.default("") }))
    .max(6, "Up to 6 badges."),
});
export type ProductBadge = z.infer<typeof badgesSchema>["items"][number];
export const BADGES_DEFAULT: ProductBadge[] = [
  { icon: "certified", text: "Silk Mark certified", link: "" },
  { icon: "truck", text: "Free shipping above ₹5,000", link: "" },
  { icon: "exchange", text: "7-day exchange", link: "" },
  { icon: "video", text: "See it on video call", link: "/video-call" },
];

export async function getProductBadges(): Promise<ProductBadge[]> {
  await connection();
  return (await read("product-badges", badgesSchema, { items: BADGES_DEFAULT })).items;
}

/** Badges for one product: its own list ([] = hidden), or the common badges when it has none of its own (null). */
export function productBadges(own: unknown, common: ProductBadge[]): ProductBadge[] {
  if (own == null) return common;
  const parsed = badgesSchema.shape.items.safeParse(own);
  return parsed.success ? parsed.data : common;
}
