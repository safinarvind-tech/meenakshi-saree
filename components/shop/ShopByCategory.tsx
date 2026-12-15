import { getShopByCategory } from "@/lib/catalog";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";
import { CategoryTabs } from "@/components/shop/CategoryTabs";

/** Homepage "Shop by Category". Tabs, sub-categories and their order come from Admin → Categories. */
export async function ShopByCategory() {
  const tabs = await getShopByCategory();
  if (tabs.length === 0) return null;
  const panels: Record<string, React.ReactNode> = {};
  for (const t of tabs) {
    for (const p of t.panels) {
      panels[p.key] = (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-7">
          {p.products.map((product) => (
            <ProductCard key={product.id} product={product} eyebrow={p.name} />
          ))}
        </div>
      );
    }
  }
  return (
    <section className="bg-soft py-14 sm:py-[88px]">
      <div className="wrap">
        <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">Find your fit</p>
        <h2 className="h-display mt-2 mb-6 text-[30px] leading-tight sm:mb-8 sm:text-[42px]">Shop by Category</h2>
        <CategoryTabs
          tabs={tabs.map((t) => ({
            id: t.id,
            name: t.name,
            chips: t.panels.map((p) => ({ key: p.key, name: p.name, slug: p.slug, total: p.total })),
          }))}
          panels={panels}
        />
      </div>
    </section>
  );
}

export function ShopByCategorySkeleton() {
  return (
    <section className="bg-soft py-14 sm:py-[88px]">
      <div className="wrap">
        <div className="mb-8 h-12 w-72 animate-pulse rounded-lg bg-white/70" />
        <div className="mb-6 flex gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[46px] w-32 animate-pulse rounded-lg bg-white/70" />
          ))}
        </div>
        <ProductGridSkeleton />
      </div>
    </section>
  );
}
