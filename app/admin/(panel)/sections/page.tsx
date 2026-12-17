import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatINR } from "@/lib/format";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { SectionForm, type PickCategory, type PickProduct } from "@/components/admin/SectionForm";
import { deleteSection, moveSection, saveSection, toggleSection } from "./actions";

export const metadata = { title: "Homepage sections" };

export default function SectionsPage() {
  return (
    <>
      <PageHeader
        title="Homepage sections"
        action={
          <Link href="/" target="_blank" className="btn-outline">
            <ExternalLink className="size-4" /> See the homepage
          </Link>
        }
      >
        Your own rows of products on the homepage, shown after Shop by Category in this order. They get the same look as the other sections: small text above the heading, alternating background colours and a View all button. A section with nothing for sale is hidden automatically.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Sections />
      </Suspense>
    </>
  );
}

const iconBtn = "grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink disabled:cursor-default disabled:opacity-30";

async function Sections() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const [sections, productRows, categoryRows] = await Promise.all([
    db.homeSection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { category: { select: { name: true } } } }),
    db.product.findMany({
      where: { status: { not: "ARCHIVED" } },
      orderBy: { createdAt: "desc" },
      take: 500,
      select: { id: true, name: true, sku: true, price: true, status: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } },
    }),
    db.category.findMany({
      where: { parentId: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, children: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } } },
    }),
  ]);
  const products: PickProduct[] = productRows.map((p) => ({ id: p.id, name: p.name, sku: p.sku, price: p.price, status: p.status, image: p.images[0]?.url ?? null }));
  const categories: PickCategory[] = categoryRows;

  const what = (s: (typeof sections)[number]) =>
    s.source === "CATEGORY"
      ? s.category
        ? `Newest in ${s.category.name}`
        : "Category was deleted. Choose another."
      : s.source === "PRICE"
        ? `Everything up to ${s.maxPrice != null ? formatINR(s.maxPrice) : "—"}`
        : `${s.productIds.length} chosen product${s.productIds.length === 1 ? "" : "s"}`;

  return (
    <div className="space-y-4">
      {sections.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-muted">No sections yet. Add your first one below, e.g. “Bridal Collection” or “Under ₹5,000”.</p>
      )}
      {sections.map((s, i) => (
        <Card key={s.id}>
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1 max-sm:basis-full">
              {(s.eyebrow || s.description) && <p className="text-xs tracking-[0.14em] text-muted uppercase">{s.eyebrow || s.description}</p>}
              <p className="font-serif text-2xl">{s.title}</p>
              <p className="mt-1 text-sm text-muted">
                {what(s)} · shows up to {s.limit}
              </p>
              {!s.visible && <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Hidden from website</span>}
            </div>
            <div className="flex items-center gap-1">
              <form action={moveSection.bind(null, s.id, "up")}>
                <button className={iconBtn} disabled={i === 0} aria-label={`Move “${s.title}” up`} title="Move up">
                  <ArrowUp className="size-4" />
                </button>
              </form>
              <form action={moveSection.bind(null, s.id, "down")}>
                <button className={iconBtn} disabled={i === sections.length - 1} aria-label={`Move “${s.title}” down`} title="Move down">
                  <ArrowDown className="size-4" />
                </button>
              </form>
              <form action={toggleSection.bind(null, s.id)}>
                <button className="btn-outline ml-1 px-3 py-1.5 text-sm">{s.visible ? "Hide" : "Show"}</button>
              </form>
            </div>
          </div>
          <details className="mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-medium">Edit</summary>
            <div className="mt-4">
              <SectionForm
                action={saveSection.bind(null, s.id)}
                initial={{
                  eyebrow: s.eyebrow,
                  title: s.title,
                  description: s.description,
                  source: s.source,
                  categoryId: s.categoryId,
                  maxPrice: s.maxPrice,
                  productIds: s.productIds,
                  limit: s.limit,
                }}
                products={products}
                categories={categories}
                submitLabel="Save changes"
              />
              <form action={deleteSection.bind(null, s.id)} className="mt-4 border-t border-line pt-3">
                <ConfirmButton message={`Delete the section “${s.title}”? The products themselves are not deleted.`} className="cursor-pointer py-1 text-sm text-danger hover:underline">
                  Delete this section
                </ConfirmButton>
              </form>
            </div>
          </details>
        </Card>
      ))}
      <Card className="border-2 border-dashed border-line bg-transparent! shadow-none!">
        <h2 className="mb-4 font-serif text-2xl">Add a section</h2>
        <SectionForm action={saveSection.bind(null, null)} products={products} categories={categories} submitLabel="Add section" />
      </Card>
    </div>
  );
}
