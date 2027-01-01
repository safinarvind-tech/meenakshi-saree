import { db } from "@/lib/db";
import { getProductBadges } from "@/lib/pages";
import type { ColourPick, SectionToggle } from "@/components/admin/ProductExtras";

/** What the admin product form needs besides the product: categories, colour-link choices, homepage sections and sizes. */
export async function getProductFormData(product?: { id: string; colourGroup: string | null }) {
  const [categories, others, sections, sizes, commonBadges] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.product.findMany({
      where: { status: { not: "ARCHIVED" }, ...(product ? { id: { not: product.id } } : {}) },
      orderBy: { name: "asc" },
      take: 1000,
      select: {
        id: true,
        name: true,
        sku: true,
        colour: true,
        colourHex: true,
        colourGroup: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
      },
    }),
    db.homeSection.findMany({
      where: { source: "PRODUCTS" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, title: true, visible: true, productIds: true },
    }),
    product
      ? db.productSize.findMany({
          where: { productId: product.id },
          orderBy: { sortOrder: "asc" },
          select: { label: true, stock: true, image: true, price: true },
        })
      : Promise.resolve([]),
    getProductBadges(),
  ]);
  const colourProducts: ColourPick[] = others.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    colour: p.colour,
    colourHex: p.colourHex,
    image: p.images[0]?.url ?? null,
  }));
  const colourLinked = product?.colourGroup ? others.filter((p) => p.colourGroup === product.colourGroup).map((p) => p.id) : [];
  const sectionToggles: SectionToggle[] = sections.map((s) => ({
    id: s.id,
    title: s.title,
    visible: s.visible,
    on: product ? s.productIds.includes(product.id) : false,
  }));
  return { categories, colourProducts, colourLinked, sections: sectionToggles, sizes, commonBadges };
}
