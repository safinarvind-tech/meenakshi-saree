import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatINR } from "@/lib/format";
import { Empty, PageHeader, ProductBadge, TableSkeleton, Tabs, td, th } from "@/components/admin/ui";
import { BulkDelete, RowCheck, StatusSelect } from "@/components/admin/ProductListControls";
import { deleteSelectedProducts, setProductStatus } from "./actions";
import type { Prisma, ProductStatus } from "@/generated/prisma/client";

export const metadata = { title: "Products" };

type SP = Record<string, string | string[] | undefined>;

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <Suspense fallback={<PageHeader title="Products" />}>
        <Header searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<TableSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Header({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" && sp.category !== "none" ? sp.category : undefined;
  return (
    <PageHeader
      title="Products"
      action={
        <Link href={category ? `/admin/products/new?category=${category}` : "/admin/products/new"} className="btn-primary">
          <Plus className="size-4" /> Add product
        </Link>
      }
    />
  );
}

const TAB_STATUSES: ProductStatus[] = ["ACTIVE", "SOLD_OUT", "DRAFT", "ARCHIVED"];

async function ProductList({ searchParams }: { searchParams: Promise<SP> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && TAB_STATUSES.includes(sp.status as ProductStatus) ? (sp.status as ProductStatus) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const lowStock = sp.stock === "low";
  const category = typeof sp.category === "string" ? sp.category : "";
  const categories = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, parentId: true } });
  const inCategory = category ? categories.filter((c) => c.id === category || c.parentId === category).map((c) => c.id) : [];

  const where: Prisma.ProductWhereInput = {
    // Deleted products (kept only for order history) show only under their own tab
    status: status ?? { not: "ARCHIVED" },
    ...(lowStock ? { stock: { lte: 1 }, status: "ACTIVE" } : {}),
    ...(category === "none" ? { categoryId: null } : category ? { categoryId: { in: inCategory } } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [products, counts] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 300,
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, category: { include: { parent: { select: { name: true } } } } },
    }),
    db.product.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: ProductStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const all = counts.filter((c) => c.status !== "ARCHIVED").reduce((n, c) => n + c._count, 0);
  const canDelete = admin.role === "OWNER";
  const canEdit = admin.role !== "STAFF";
  const typeOf = (p: (typeof products)[number]) => (p.category ? [p.category.parent?.name, p.category.name].filter(Boolean).join(" · ") : "—");

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Tabs
          items={[
            { href: "/admin/products", label: "All", active: !status && !lowStock, count: all },
            { href: "/admin/products?status=ACTIVE", label: "Active", active: status === "ACTIVE", count: count("ACTIVE") },
            { href: "/admin/products?status=SOLD_OUT", label: "Sold out", active: status === "SOLD_OUT", count: count("SOLD_OUT") },
            { href: "/admin/products?status=DRAFT", label: "Hidden", active: status === "DRAFT", count: count("DRAFT") },
            { href: "/admin/products?stock=low", label: "Low stock", active: lowStock },
            ...(count("ARCHIVED") > 0
              ? [{ href: "/admin/products?status=ARCHIVED", label: "Deleted", active: status === "ARCHIVED", count: count("ARCHIVED") }]
              : []),
          ]}
        />
        <form className="mb-5 flex w-full gap-2 sm:w-auto">
          {status && <input type="hidden" name="status" value={status} />}
          <select name="category" defaultValue={category} aria-label="Category" className="field w-auto max-w-[45%] py-2 sm:max-w-56">
            <option value="">All categories</option>
            {categories
              .filter((m) => !m.parentId)
              .map((m) => [
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>,
                ...categories
                  .filter((c) => c.parentId === m.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {"   "}
                      {c.name}
                    </option>
                  )),
              ])}
            <option value="none">No category</option>
          </select>
          <input name="q" defaultValue={q} placeholder="Search name or SKU" className="field w-full py-2 sm:w-56" />
          <button className="btn-outline shrink-0 px-4 py-2 text-sm">Show</button>
        </form>
      </div>
      {status === "ARCHIVED" && (
        <p className="mb-4 rounded-2xl bg-white px-4 py-3 text-sm text-muted">
          Deleted products that had orders. They are not on the website and not counted in stock; they are kept so past orders and invoices stay complete.
        </p>
      )}
      {/* Kept even when the list is empty, so "2 products deleted." stays visible after deleting the last ones */}
      {status !== "ARCHIVED" && <BulkDelete action={deleteSelectedProducts} canDelete={canDelete} />}
      {products.length === 0 ? (
        <Empty>No products found.</Empty>
      ) : (
        <>

          {/* Phones */}
          <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl bg-white md:hidden">
            {products.map((p) => (
              <li key={p.id} className="flex items-center gap-3 p-3">
                {canDelete && status !== "ARCHIVED" && <RowCheck id={p.id} name={p.name} />}
                <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 active:bg-mist">
                  <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-soft">
                    {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="48px" className="object-cover object-top" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {p.sku} · {typeOf(p)}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-sm">
                      {formatINR(p.price)}
                      <span className={p.stock <= 1 ? "font-medium text-danger" : "text-muted"}>· {p.stock} in stock</span>
                    </span>
                  </span>
                </Link>
                {canEdit && p.status !== "ARCHIVED" ? (
                  <StatusSelect status={p.status} name={p.name} action={setProductStatus.bind(null, p.id)} />
                ) : (
                  <ProductBadge status={p.status} />
                )}
              </li>
            ))}
          </ul>

          {/* Larger screens */}
          <div className="hidden overflow-x-auto rounded-2xl bg-white md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-line">
                <tr>
                  {canDelete && status !== "ARCHIVED" && (
                    <th className={`${th} w-10`}>
                      <span className="sr-only">Select</span>
                    </th>
                  )}
                  <th className={th}>Products</th>
                  <th className={th}>Category</th>
                  <th className={th}>Price</th>
                  <th className={th}>Stock</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-mist/60">
                    {canDelete && status !== "ARCHIVED" && (
                      <td className={td}>
                        <RowCheck id={p.id} name={p.name} />
                      </td>
                    )}
                    <td className={td}>
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-soft">
                          {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="44px" className="object-cover object-top" />}
                        </span>
                        <span>
                          <span className="block font-medium hover:underline">{p.name}</span>
                          <span className="text-xs text-muted">{p.sku}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={td}>{typeOf(p)}</td>
                    <td className={td}>{formatINR(p.price)}</td>
                    <td className={`${td} ${p.stock <= 1 ? "font-medium text-danger" : ""}`}>{p.stock}</td>
                    <td className={td}>
                      {canEdit && p.status !== "ARCHIVED" ? (
                        <StatusSelect status={p.status} name={p.name} action={setProductStatus.bind(null, p.id)} />
                      ) : (
                        <ProductBadge status={p.status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
