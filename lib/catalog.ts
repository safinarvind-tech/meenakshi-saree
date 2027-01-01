import { cache } from "react";
import { connection } from "next/server";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Storefront reads.
 * - Each exported function calls connection() first, so pages render at request time and the build
 *   never needs a database.
 * - The database results are cached on the server under the CATALOG_TAG tag, so many visitors share one
 *   query. Admin changes and orders clear the tag (see lib/catalog-cache.ts), and entries also expire
 *   on their own after a few minutes, so stock shown in the shop stays close to real time.
 *   Checkout always re-checks stock and prices in the database.
 */
export const CATALOG_TAG = "catalog";

/** Products customers can see. Sold-out ones stay on the website, marked "Sold out". */
const SHOWN: Prisma.ProductWhereInput["status"] = { in: ["ACTIVE", "SOLD_OUT"] };

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  price: true,
  compareAtPrice: true,
  badge: true,
  stock: true,
  status: true,
  colour: true,
  colourHex: true,
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export async function getCategories() {
  await connection();
  return cachedCategories();
}
async function cachedCategories() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  return db.category.findMany({ where: { visible: true }, orderBy: categoryOrder });
}

const categoryOrder = [{ sortOrder: "asc" as const }, { name: "asc" as const }];

export type MenuCategory = { name: string; label: string; slug: string; children: { name: string; slug: string }[] };

/** Main categories (and their sub-categories) switched on for the top menu. */
export async function getMenuCategories(): Promise<MenuCategory[]> {
  await connection();
  return cachedMenuCategories();
}
async function cachedMenuCategories() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const rows = await db.category.findMany({
    where: { parentId: null, visible: true, showInMenu: true },
    orderBy: categoryOrder,
    select: {
      name: true,
      slug: true,
      menuLabel: true,
      children: { where: { visible: true, showInMenu: true }, orderBy: categoryOrder, select: { name: true, slug: true } },
    },
  });
  return rows.map((r) => ({ name: r.name, label: r.menuLabel || r.name, slug: r.slug, children: r.children }));
}

export type CategoryPanel = { key: string; name: string; slug: string; total: number; products: ProductCardData[] };
export type CategoryTab = { id: string; name: string; slug: string; panels: CategoryPanel[] };

/**
 * "Shop by Category" on the homepage: main categories as tabs, their sub-categories as chips, up to 8
 * products each. It lists the same categories as the top menu; empty ones show a "coming soon" note.
 */
export async function getShopByCategory(perPanel = 8): Promise<CategoryTab[]> {
  await connection();
  return cachedShopByCategory(perPanel);
}
async function cachedShopByCategory(perPanel: number) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const mains = await db.category.findMany({
    where: { parentId: null, visible: true, showOnHome: true },
    orderBy: categoryOrder,
    select: {
      id: true,
      name: true,
      slug: true,
      children: { where: { visible: true }, orderBy: categoryOrder, select: { id: true, name: true, slug: true } },
    },
  });
  const ids = mains.flatMap((m) => [m.id, ...m.children.map((c) => c.id)]);
  if (ids.length === 0) return [];
  const products = await db.product.findMany({
    where: { status: SHOWN, categoryId: { in: ids } },
    orderBy: { createdAt: "desc" },
    take: 1000,
    select: { ...cardSelect, categoryId: true },
  });
  const panel = (key: string, name: string, slug: string, catIds: string[]): CategoryPanel => {
    const all = products.filter((p) => p.categoryId != null && catIds.includes(p.categoryId));
    return { key, name, slug, total: all.length, products: all.slice(0, perPanel) };
  };
  return mains.map((m) => {
    const subs = m.children.map((c) => panel(c.id, c.name, c.slug, [c.id]));
    const whole = panel(m.id, m.name, m.slug, [m.id, ...m.children.map((c) => c.id)]);
    // Products put straight into the main category (not a sub-category) get an "All" chip first
    const direct = products.some((p) => p.categoryId === m.id);
    const panels = subs.length === 0 ? [whole] : direct ? [{ ...whole, name: `All ${m.name}` }, ...subs] : subs;
    return { id: m.id, name: m.name, slug: m.slug, panels };
  });
}

/** Banners switched on in the admin, newest first. They play as a slideshow on the homepage. */
export async function getActiveBanners() {
  await connection();
  return cachedActiveBanners();
}
async function cachedActiveBanners() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  return db.banner.findMany({ where: { active: true }, orderBy: { createdAt: "desc" }, take: 8 });
}

export async function getNewArrivals(limit = 8) {
  await connection();
  return cachedNewArrivals(limit);
}
async function cachedNewArrivals(limit: number) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  return db.product.findMany({
    where: { status: SHOWN },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
}

export const SORTS = {
  new: { label: "Newest", orderBy: { createdAt: "desc" } },
  "price-asc": { label: "Price: low to high", orderBy: { price: "asc" } },
  "price-desc": { label: "Price: high to low", orderBy: { price: "desc" } },
} as const satisfies Record<string, { label: string; orderBy: Prisma.ProductOrderByWithRelationInput }>;
export type SortKey = keyof typeof SORTS;

export type ShopFilters = {
  category?: string;
  q?: string;
  colour?: string;
  occasion?: string;
  min?: number; // rupees
  max?: number; // rupees
  inStock?: boolean;
  sort?: SortKey;
  page?: number;
};

const PAGE_SIZE = 12;

export async function searchProducts(f: ShopFilters) {
  await connection();
  return cachedSearch(f);
}
async function cachedSearch(f: ShopFilters) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const where: Prisma.ProductWhereInput = { status: SHOWN };
  // A main category also shows the products of its sub-categories
  if (f.category) where.category = { OR: [{ slug: f.category }, { parent: { slug: f.category } }] };
  if (f.colour) where.colour = { contains: f.colour, mode: "insensitive" };
  if (f.occasion) where.occasion = { equals: f.occasion, mode: "insensitive" };
  if (f.inStock) {
    where.stock = { gt: 0 };
    where.status = "ACTIVE";
  }
  if (f.min != null || f.max != null) {
    where.price = {
      ...(f.min != null ? { gte: f.min * 100 } : {}),
      ...(f.max != null ? { lte: f.max * 100 } : {}),
    };
  }
  if (f.q) {
    where.OR = [
      { name: { contains: f.q, mode: "insensitive" } },
      { description: { contains: f.q, mode: "insensitive" } },
      { colour: { contains: f.q, mode: "insensitive" } },
      { detailsText: { contains: f.q, mode: "insensitive" } },
      { seoKeywords: { contains: f.q, mode: "insensitive" } },
    ];
  }
  const page = Math.max(1, f.page ?? 1);
  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: SORTS[f.sort ?? "new"].orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: cardSelect,
    }),
    db.product.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Distinct filter values for the shop sidebar: only those of the category being viewed (and its sub-categories). */
export async function getFilterOptions(category?: string) {
  await connection();
  return cachedFilterOptions(category ?? "");
}
async function cachedFilterOptions(category: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const inCategory: Prisma.ProductWhereInput = category ? { category: { OR: [{ slug: category }, { parent: { slug: category } }] } } : {};
  const [colours, occasions] = await Promise.all([
    db.product.findMany({ where: { status: SHOWN, colour: { not: null }, ...inCategory }, distinct: ["colour"], select: { colour: true } }),
    db.product.findMany({ where: { status: SHOWN, occasion: { not: null }, ...inCategory }, distinct: ["occasion"], select: { occasion: true } }),
  ]);
  return {
    colours: colours.map((c) => c.colour!).sort(),
    occasions: occasions.map((o) => o.occasion!).sort(),
  };
}

export const getProductBySlug = cache(async (slug: string) => {
  await connection();
  return cachedProduct(slug);
});
async function cachedProduct(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const product = await db.product.findFirst({
    where: { slug, status: SHOWN },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      sizes: { orderBy: { sortOrder: "asc" }, select: { label: true, stock: true, image: true, price: true } },
      category: true,
    },
  });
  if (!product) return null;
  // The same design in other colours (Admin → product → Colours)
  const colourVersions = product.colourGroup
    ? await db.product.findMany({
        where: { colourGroup: product.colourGroup, status: SHOWN },
        orderBy: { createdAt: "asc" },
        select: { id: true, slug: true, name: true, colour: true, colourHex: true, stock: true, status: true },
      })
    : [];
  return { ...product, colourVersions: colourVersions.length > 1 ? colourVersions : [] };
}

export async function getRelatedProducts(productId: string, categoryId: string | null, limit = 4) {
  await connection();
  return cachedRelated(productId, categoryId, limit);
}
async function cachedRelated(productId: string, categoryId: string | null, limit: number) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  return db.product.findMany({
    where: { status: SHOWN, id: { not: productId }, ...(categoryId ? { categoryId } : {}) },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: cardSelect,
  });
}

export type HomeSectionData = {
  id: string;
  /** small text shown above the heading */
  subtext: string;
  title: string;
  viewAll: string;
  products: ProductCardData[];
};

/** Admin → Homepage sections. Sections with no products for sale are left out. */
export async function getHomeSections(): Promise<HomeSectionData[]> {
  await connection();
  return cachedHomeSections();
}
async function cachedHomeSections(): Promise<HomeSectionData[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const sections = await db.homeSection.findMany({
    where: { visible: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { category: { select: { id: true, slug: true, visible: true, children: { select: { id: true } } } } },
  });
  const out: HomeSectionData[] = [];
  for (const s of sections) {
    const take = Math.min(Math.max(s.limit, 1), 12);
    let products: ProductCardData[] = [];
    let viewAll = `/collections/${s.id}`;
    if (s.source === "CATEGORY") {
      if (!s.category?.visible) continue;
      products = await db.product.findMany({
        where: { status: SHOWN, categoryId: { in: [s.category.id, ...s.category.children.map((c) => c.id)] } },
        orderBy: { createdAt: "desc" },
        take,
        select: cardSelect,
      });
      viewAll = `/shop?category=${s.category.slug}`;
    } else if (s.source === "PRICE") {
      if (s.maxPrice == null) continue;
      products = await db.product.findMany({
        where: { status: SHOWN, price: { lte: s.maxPrice } },
        orderBy: { createdAt: "desc" },
        take,
        select: cardSelect,
      });
      viewAll = `/shop?max=${Math.floor(s.maxPrice / 100)}`;
    } else {
      const found = await db.product.findMany({ where: { status: SHOWN, id: { in: s.productIds } }, select: cardSelect });
      const byId = new Map(found.map((p) => [p.id, p]));
      // keep the order chosen in the admin
      products = s.productIds
        .map((id) => byId.get(id))
        .filter((p): p is ProductCardData => Boolean(p))
        .slice(0, take);
    }
    if (products.length) out.push({ id: s.id, subtext: s.eyebrow || s.description, title: s.title, viewAll, products });
  }
  return out;
}

/** Every product of a hand-picked homepage section (the section's "View all" page). */
export async function getCollection(id: string) {
  await connection();
  return cachedCollection(id);
}
async function cachedCollection(id: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");
  const s = await db.homeSection.findUnique({ where: { id } });
  if (!s || !s.visible || s.source !== "PRODUCTS") return null;
  const found = await db.product.findMany({ where: { status: SHOWN, id: { in: s.productIds } }, select: cardSelect });
  const byId = new Map(found.map((p) => [p.id, p]));
  const products = s.productIds.map((pid) => byId.get(pid)).filter((p): p is ProductCardData => Boolean(p));
  return { title: s.title, subtext: s.eyebrow || s.description, products };
}
