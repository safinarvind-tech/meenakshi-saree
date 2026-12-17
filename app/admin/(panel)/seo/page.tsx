import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Check, ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { Card, Empty, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { SmallForm } from "@/components/admin/SmallForm";
import { saveProductSeo } from "./actions";

export const metadata = { title: "SEO" };

export default function SeoPage({ searchParams }: PageProps<"/admin/seo">) {
  return (
    <>
      <PageHeader title="SEO">
        How each product appears on Google. Keywords also help customers find it in the shop search. Everything here is optional: if left empty, the product name
        and description are used.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const FILTERS = [
  { key: "all", label: "All products" },
  { key: "missing", label: "No keywords yet" },
  { key: "done", label: "Has keywords" },
] as const;

function Done({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${ok ? "bg-emerald-50 text-emerald-800" : "bg-mist text-muted"}`}>
      {ok && <Check className="size-3" />}
      {label}
    </span>
  );
}

async function List({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const filter = FILTERS.some((f) => f.key === sp.show) ? (sp.show as (typeof FILTERS)[number]["key"]) : "all";

  const products = await db.product.findMany({
    where: {
      status: { not: "ARCHIVED" },
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
      ...(filter === "missing" ? { seoKeywords: "" } : filter === "done" ? { seoKeywords: { not: "" } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      name: true,
      slug: true,
      sku: true,
      status: true,
      seoTitle: true,
      seoDescription: true,
      seoKeywords: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
    },
  });

  const href = (show: string) => `/admin/seo?${new URLSearchParams({ ...(q ? { q } : {}), ...(show !== "all" ? { show } : {}) })}`;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <form action="/admin/seo" className="w-full sm:w-72">
          {filter !== "all" && <input type="hidden" name="show" value={filter} />}
          <input name="q" defaultValue={q} type="search" placeholder="Search product name or code" className="field py-2" aria-label="Search products" />
        </form>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={href(f.key)}
              className={`rounded-full px-3.5 py-1.5 text-sm ${filter === f.key ? "bg-plum text-white" : "bg-white text-ink hover:bg-tint"}`}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <Empty>No products match.</Empty>
      ) : (
        <div className="space-y-3">
          {products.map((p) => {
            const count = p.seoKeywords ? p.seoKeywords.split(",").filter((k) => k.trim()).length : 0;
            return (
              <Card key={p.id}>
                <div className="flex items-center gap-4">
                  {p.images[0] ? (
                    <Image src={p.images[0].url} alt="" width={56} height={70} className="h-[70px] w-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="h-[70px] w-14 shrink-0 rounded-lg bg-mist" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted">
                      {p.sku}
                      {p.status === "DRAFT" && " · draft"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Done ok={count > 0} label={count ? `${count} keyword${count === 1 ? "" : "s"}` : "No keywords"} />
                      <Done ok={Boolean(p.seoTitle)} label="Google title" />
                      <Done ok={Boolean(p.seoDescription)} label="Google description" />
                    </div>
                  </div>
                  {p.status === "ACTIVE" && (
                    <Link href={`/product/${p.slug}`} target="_blank" className="hidden shrink-0 text-sm text-muted hover:text-ink sm:inline-flex sm:items-center sm:gap-1">
                      <ExternalLink className="size-4" /> View
                    </Link>
                  )}
                </div>
                <details className="mt-4 border-t border-line pt-3">
                  <summary className="cursor-pointer text-sm font-medium">Edit SEO</summary>
                  <div className="mt-4">
                    <SmallForm action={saveProductSeo.bind(null, p.id)} submitLabel="Save">
                      <div className="mb-4 space-y-3">
                        <label className="block">
                          <span className="label">Keywords</span>
                          <textarea
                            name="seoKeywords"
                            rows={3}
                            defaultValue={p.seoKeywords}
                            placeholder="kanchipuram silk saree, bridal saree chennai, red pattu saree"
                            className="field"
                          />
                          <span className="mt-1 block text-xs text-muted">Separate with commas or put one per line. Up to 30.</span>
                        </label>
                        <label className="block">
                          <span className="label">Google title (uses the product name if empty)</span>
                          <input name="seoTitle" maxLength={150} defaultValue={p.seoTitle ?? ""} placeholder={p.name} className="field" />
                        </label>
                        <label className="block">
                          <span className="label">Google description (uses the product description if empty)</span>
                          <textarea name="seoDescription" rows={2} maxLength={300} defaultValue={p.seoDescription ?? ""} className="field" />
                        </label>
                      </div>
                    </SmallForm>
                  </div>
                </details>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
