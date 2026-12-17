import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCollection } from "@/lib/catalog";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";

export async function generateMetadata({ params }: PageProps<"/collections/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getCollection(id);
  return c ? { title: c.title, description: c.subtext || undefined } : { title: "Collection", robots: { index: false } };
}

/** "View all" page of a hand-picked homepage section (Admin → Homepage sections). */
export default function CollectionPage({ params }: PageProps<"/collections/[id]">) {
  return (
    <div className="wrap mt-6 sm:mt-10">
      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <Collection params={params} />
      </Suspense>
    </div>
  );
}

async function Collection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getCollection(id);
  if (!c) notFound();
  return (
    <>
      {c.subtext && <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">{c.subtext}</p>}
      <h1 className="h-display mt-2 text-3xl leading-tight sm:text-5xl">{c.title}</h1>
      <p className="mt-2 mb-6 text-muted sm:mb-8">
        {c.products.length} {c.products.length === 1 ? "piece" : "pieces"}
      </p>
      {c.products.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <p className="text-muted">These pieces have all found homes. See what else is new.</p>
          <Link href="/shop?sort=new" className="btn-primary mt-5">
            Shop new arrivals
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {c.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}
