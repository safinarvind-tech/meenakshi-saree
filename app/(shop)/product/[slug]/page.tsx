import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { readDetails } from "@/lib/product-details";
import { readOptions } from "@/lib/pricing";
import { getCommonSeo, getProductBadges, keywordList, productBadges } from "@/lib/pages";
import { BadgeIcon } from "@/components/shop/BadgeIcon";
import { Gallery } from "@/components/shop/Gallery";
import { AddToBag } from "@/components/shop/AddToBag";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [product, seo] = await Promise.all([getProductBySlug(slug), getCommonSeo()]);
  if (!product) return { title: "Product not found" };
  // One common SEO text and keyword list for every product (Admin → SEO)
  const description = (product.description || seo.text).replace(/\s+/g, " ").slice(0, 160);
  const keywords = [...new Set([product.name, product.colour, product.category?.name, ...keywordList(seo.keywords)].filter((k): k is string => Boolean(k)))];
  return {
    title: product.name,
    description,
    keywords,
    openGraph: { title: product.name, description, images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <div className="wrap mt-4 sm:mt-8">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, seo, commonBadges] = await Promise.all([getProductBySlug(slug), getCommonSeo(), getProductBadges()]);
  if (!product) notFound();
  const badges = productBadges(product.trustBadges, commonBadges); // own badges, the common ones, or none (hidden)
  const soldOut = product.status === "SOLD_OUT" || product.stock <= 0;
  // Size photos join the gallery, so choosing a size can show its photo
  const photos = [
    ...product.images,
    ...product.sizes
      .filter((z) => z.image && !product.images.some((i) => i.url === z.image))
      .map((z) => ({ id: `size-${z.label}`, url: z.image!, alt: `${product.name}, size ${z.label}` })),
  ];

  const details = [
    ...readDetails(product.details).map((r): [string, string] => [r.label, r.value]),
    ["Colour", product.colour],
    ["Occasion", product.occasion],
    ["Length", product.lengthMetres ? `${product.lengthMetres} m${product.blouseIncluded ? " (includes blouse piece)" : ""}` : null],
    ["SKU", product.sku],
  ].filter((d): d is [string, string] => Boolean(d[1]));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    image: photos.map((i) => i.url),
    brand: { "@type": "Brand", name: "Sri Meenakshi Silk House" },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (product.price / 100).toFixed(2),
      availability: !soldOut ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <nav className="mb-2 truncate text-sm text-muted sm:mb-6" aria-label="Breadcrumb">
        <Link href="/shop" className="inline-block py-2.5 hover:text-ink">
          Shop
        </Link>
        {product.category && (
          <>
            {" / "}
            <Link href={`/shop?category=${product.category.slug}`} className="inline-block py-2.5 hover:text-ink">
              {product.category.name}
            </Link>
          </>
        )}
        {" / "}
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-6 sm:gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <Gallery images={photos} name={product.name} />

        <div>
          {product.badge && <span className="rounded-full bg-plum px-3 py-1.5 text-xs text-white">{product.badge}</span>}
          <h1 className="h-display mt-3 text-3xl leading-tight sm:mt-4 sm:text-4xl">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:mt-5">
            <span className="text-3xl font-medium">{formatINR(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <>
                <s className="text-lg text-muted">{formatINR(product.compareAtPrice)}</s>
                <span className="rounded-full bg-success px-2.5 py-1 text-sm font-medium text-white">
                  {Math.round((1 - product.price / product.compareAtPrice) * 100)}% off
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">Inclusive of all taxes</p>

          {product.description && <p className="mt-6 leading-relaxed whitespace-pre-line text-ink/85">{product.description}</p>}

          {product.colourVersions.length > 0 && (
            <div className="mt-6">
              <p className="mb-2.5 text-sm text-muted">
                Colour: <span className="text-ink">{product.colour || "—"}</span>
              </p>
              <ul className="flex flex-wrap gap-2.5" aria-label="Other colours">
                {product.colourVersions.map((v) => {
                  const current = v.id === product.id;
                  return (
                    <li key={v.id}>
                      <Link
                        href={`/product/${v.slug}`}
                        aria-current={current ? "true" : undefined}
                        title={[v.colour || v.name, v.status === "SOLD_OUT" || v.stock <= 0 ? "sold out" : ""].filter(Boolean).join(", ")}
                        className={`grid size-11 place-items-center rounded-full border-2 transition ${current ? "border-plum" : "border-transparent hover:border-line"}`}
                      >
                        <span className="size-8 rounded-full border border-black/10" style={{ background: v.colourHex ?? "#ddd" }} />
                        <span className="sr-only">{v.colour || v.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="mt-8">
            <AddToBag
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                stock: soldOut ? 0 : product.stock,
                image: product.images[0]?.url ?? null,
                options: readOptions(product.options),
                sizes: product.sizes.map((z) => ({ ...z, stock: soldOut ? 0 : z.stock })),
              }}
            />
          </div>

          {badges.length > 0 && (
            <ul className="mt-8 grid grid-cols-2 gap-3 rounded-2xl bg-white p-5 text-sm sm:p-6 sm:text-base">
              {badges.map((b, i) => (
                <li key={i} className="flex items-center gap-2.5 sm:gap-3">
                  <BadgeIcon icon={b.icon} className="size-5 shrink-0 text-gold" />
                  {b.link ? (
                    <Link
                      href={b.link}
                      className="underline underline-offset-4"
                      {...(b.link.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    >
                      {b.text}
                    </Link>
                  ) : (
                    b.text
                  )}
                </li>
              ))}
            </ul>
          )}

          {details.length > 0 && (
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {details.map(([k, v], i) => (
                <div key={`${i}-${k}`} className="flex justify-between gap-6 py-3 text-base">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {(seo.heading || seo.text) && (
        <section className="mt-12 rounded-2xl bg-white p-5 sm:mt-16 sm:p-8" aria-label={seo.heading || "About our collection"}>
          {seo.heading && <h2 className="font-serif text-2xl sm:text-3xl">{seo.heading}</h2>}
          {seo.text && <p className={`leading-relaxed whitespace-pre-line text-ink/80 ${seo.heading ? "mt-3" : ""}`}>{seo.text}</p>}
        </section>
      )}

      <section className="mt-16 sm:mt-24">
        <h2 className="h-display mb-6 text-3xl sm:mb-8 sm:text-4xl">You may also love</h2>
        <Suspense fallback={<ProductGridSkeleton />}>
          <Related productId={product.id} categoryId={product.categoryId} />
        </Suspense>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

async function Related({ productId, categoryId }: { productId: string; categoryId: string | null }) {
  const items = await getRelatedProducts(productId, categoryId);
  if (items.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {items.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-6 sm:gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div className="aspect-[3/4] animate-pulse rounded-2xl bg-soft" />
      <div className="space-y-4">
        <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-soft" />
        <div className="h-8 w-1/3 animate-pulse rounded-2xl bg-soft" />
        <div className="h-48 animate-pulse rounded-2xl bg-soft" />
      </div>
    </div>
  );
}
