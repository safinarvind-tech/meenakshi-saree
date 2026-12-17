import Link from "next/link";
import { Suspense } from "react";
import { getHomeSections, getNewArrivals } from "@/lib/catalog";
import { Hero, HeroSkeleton } from "@/components/shop/Hero";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";
import { ShopByCategory, ShopByCategorySkeleton } from "@/components/shop/ShopByCategory";
import { StayInTheLoopSection, StoriesSection, VideoCallSection } from "@/components/shop/HomeSections";

async function NewArrivals() {
  const products = await getNewArrivals(4);
  if (products.length === 0) {
    return <p className="rounded-2xl bg-white p-10 text-center text-muted">New sarees are on the loom. Check back soon.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

/** Sections made in Admin → Homepage sections, shown after Shop by Category. */
async function CustomSections() {
  const sections = await getHomeSections();
  if (!sections.length) return null;
  return (
    <div className="pb-14 sm:pb-20">
      {sections.map((s) => (
        <section key={s.id} className="wrap mt-14 sm:mt-20" aria-labelledby={`hs-${s.id}`}>
          {s.eyebrow && <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">{s.eyebrow}</p>}
          <div className="mt-2 mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 id={`hs-${s.id}`} className="h-display text-[30px] leading-tight sm:text-[42px]">
                {s.title}
              </h2>
              {s.description && <p className="mt-2 max-w-2xl text-muted">{s.description}</p>}
            </div>
            {s.viewAll && (
              <Link href={s.viewAll} className="btn-outline hidden shrink-0 sm:inline-flex">
                View all
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {s.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {s.viewAll && (
            <Link href={s.viewAll} className="btn-outline mt-5 w-full sm:hidden">
              View all
            </Link>
          )}
        </section>
      ))}
    </div>
  );
}

const SectionSkeleton = () => <div className="h-[520px] bg-mist" />;

/** Homepage order from the design handoff and the change request of 16 Dec 2026. Questions now live on /faq. */
export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>
      <div className="saree-border" aria-hidden />

      <section className="wrap mt-12 sm:mt-16">
        <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">Just off the loom</p>
        <div className="mt-2 mb-6 flex items-end justify-between gap-4">
          <h2 className="h-display text-[30px] leading-tight sm:text-[42px]">New Arrivals</h2>
          <Link href="/shop?sort=new" className="btn-outline hidden sm:inline-flex">
            View all new arrivals
          </Link>
        </div>
        <Suspense fallback={<ProductGridSkeleton />}>
          <NewArrivals />
        </Suspense>
        <Link href="/shop?sort=new" className="btn-outline mt-5 w-full sm:hidden">
          View all new arrivals
        </Link>
      </section>

      <div className="mt-14 sm:mt-20">
        <Suspense fallback={<ShopByCategorySkeleton />}>
          <ShopByCategory />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <CustomSections />
      </Suspense>

      <Suspense fallback={<SectionSkeleton />}>
        <VideoCallSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <StoriesSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <StayInTheLoopSection />
      </Suspense>
    </>
  );
}
