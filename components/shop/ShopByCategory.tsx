import Link from "next/link";
import { getShopByCategory } from "@/lib/catalog";
import { getStoreInfo, whatsappHref } from "@/lib/store";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";
import { CategoryTabs } from "@/components/shop/CategoryTabs";
import { WhatsAppIcon } from "@/components/shop/SocialIcons";

/** Homepage "Shop by Category". Tabs, sub-categories and their order come from Admin → Categories, same as the top menu. */
export async function ShopByCategory() {
  const [tabs, store] = await Promise.all([getShopByCategory(), getStoreInfo()]);
  if (tabs.length === 0) return null;
  const panels: Record<string, React.ReactNode> = {};
  for (const t of tabs) {
    for (const p of t.panels) {
      panels[p.key] =
        p.products.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-7">
            {p.products.map((product) => (
              <ProductCard key={product.id} product={product} eyebrow={p.name.replace(/^All /, "")} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center sm:py-16">
            <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">Coming soon online</p>
            <p className="mt-3 font-serif text-2xl sm:text-3xl">{p.name}</p>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
              We are adding these to the website. Visit our Mylapore store, or message us and we will send you photos of what is in stock.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={whatsappHref(store.whatsapp, `Hi, I'd like to see your ${p.name.replace(/^All /, "")}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn bg-whatsapp text-white hover:brightness-95"
              >
                <WhatsAppIcon className="size-[18px]" /> WhatsApp us
              </a>
              <Link href="/our-store" className="btn-outline">
                Visit our store
              </Link>
            </div>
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
