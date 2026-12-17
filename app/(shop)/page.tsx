import Link from "next/link";
import { Suspense } from "react";
import { getHomeSections, getNewArrivals, type HomeSectionData } from "@/lib/catalog";
import { Hero, HeroSkeleton } from "@/components/shop/Hero";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";
import { ShopByCategory, ShopByCategorySkeleton } from "@/components/shop/ShopByCategory";
import { StayInTheLoopSection, StoriesSection, TONE_BG, VideoCallSection, type Tone } from "@/components/shop/HomeSections";

/**
 * Every product section follows the same pattern, so sections added in the admin look like the rest:
 * small label above the heading, the products, then a centred "View all" button underneath.
 */
const eyebrowClass = "text-xs font-medium tracking-[0.2em] text-plum uppercase";
const headingClass = "h-display mt-2 mb-6 text-[30px] leading-tight sm:mb-8 sm:text-[42px]";

function ProductGrid({ products }: { products: HomeSectionData["products"] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function ViewAll({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 text-center sm:mt-8">
      <Link href={href} className="btn-outline">
        {children}
      </Link>
    </div>
  );
}

async function NewArrivals() {
  const products = await getNewArrivals(4);
  if (products.length === 0) {
    return <p className="rounded-2xl bg-white p-10 text-center text-muted">New sarees are on the loom. Check back soon.</p>;
  }
  return <ProductGrid products={products} />;
}

/** One section made in Admin → Homepage sections. */
function CustomSection({ s, tone }: { s: HomeSectionData; tone: Tone }) {
  return (
    <section className={`${TONE_BG[tone]} py-14 sm:py-[88px]`} aria-labelledby={`hs-${s.id}`}>
      <div className="wrap">
        {s.subtext && <p className={eyebrowClass}>{s.subtext}</p>}
        <h2 id={`hs-${s.id}`} className={headingClass}>
          {s.title}
        </h2>
        <ProductGrid products={s.products} />
        <ViewAll href={s.viewAll}>View all {s.title}</ViewAll>
      </div>
    </section>
  );
}

/**
 * Everything after Shop by Category (which is sandal). Backgrounds keep alternating ivory / sandal
 * however many sections the admin adds.
 */
async function LowerSections() {
  const sections = await getHomeSections();
  const tone = (i: number): Tone => (i % 2 === 0 ? "mist" : "soft");
  const n = sections.length;
  return (
    <>
      {sections.map((s, i) => (
        <CustomSection key={s.id} s={s} tone={tone(i)} />
      ))}
      <Suspense fallback={<SectionSkeleton tone={tone(n)} />}>
        <VideoCallSection tone={tone(n)} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton tone={tone(n + 1)} />}>
        <StoriesSection tone={tone(n + 1)} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton tone={tone(n + 2)} />}>
        <StayInTheLoopSection tone={tone(n + 2)} />
      </Suspense>
    </>
  );
}

const SectionSkeleton = ({ tone = "mist" }: { tone?: Tone }) => <div className={`h-[520px] ${TONE_BG[tone]}`} />;

/** Homepage order from the design handoff and the change request of 16 Dec 2026. Questions now live on /faq. */
export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>
      <div className="saree-border" aria-hidden />

      <section className="bg-mist py-14 sm:py-[88px]">
        <div className="wrap">
          <p className={eyebrowClass}>Just off the loom</p>
          <h2 className={headingClass}>New Arrivals</h2>
          <Suspense fallback={<ProductGridSkeleton />}>
            <NewArrivals />
          </Suspense>
          <ViewAll href="/shop?sort=new">View all new arrivals</ViewAll>
        </div>
      </section>

      <Suspense fallback={<ShopByCategorySkeleton />}>
        <ShopByCategory />
      </Suspense>

      <Suspense fallback={<SectionSkeleton />}>
        <LowerSections />
      </Suspense>
    </>
  );
}
