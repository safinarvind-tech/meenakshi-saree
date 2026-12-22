import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { Empty, PageHeader, ProductBadge, TableSkeleton, Tabs, td, th } from "@/components/admin/ui";
import { StockInput } from "@/components/admin/StockInput";
import { setSizeStock, setStock } from "../products/actions";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Stock management" };

type SP = Record<string, string | string[] | undefined>;

export default function StockPage({ searchParams }: PageProps<"/admin/stock">) {
  return (
    <>
      <PageHeader title="Stock management">How many pieces of each product you have. Deleted products are not counted.</PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Stock searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Products that still exist; deleted ones are kept only for order history. */
const notDeleted: Prisma.ProductWhereInput = { status: { not: "ARCHIVED" } };

async function Stock({ searchParams }: { searchParams: Promise<SP> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  const show = sp.show === "low" || sp.show === "out" ? sp.show : "";

  const mains = await db.category.findMany({ where: { parentId: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } });
  const inType: Prisma.ProductWhereInput = type ? { category: { OR: [{ id: type }, { parentId: type }] } } : {};
  const where: Prisma.ProductWhereInput = {
    ...notDeleted,
    ...inType,
    ...(show === "low" ? { stock: { lte: 1 } } : show === "out" ? { OR: [{ stock: 0 }, { status: "SOLD_OUT" }] } : {}),
    ...(q ? { AND: [{ OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] }] } : {}),
  };

  const [products, totals, typeTotals, soldOut, low] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      take: 500,
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        sizes: { orderBy: { sortOrder: "asc" }, select: { id: true, label: true, stock: true } },
        category: { include: { parent: { select: { name: true } } } },
      },
    }),
    db.product.aggregate({ where: notDeleted, _count: true, _sum: { stock: true } }),
    db.product.aggregate({ where: { ...notDeleted, ...inType }, _count: true, _sum: { stock: true } }),
    db.product.count({ where: { ...notDeleted, ...inType, OR: [{ stock: 0 }, { status: "SOLD_OUT" }] } }),
    db.product.count({ where: { ...notDeleted, ...inType, stock: { lte: 1 } } }),
  ]);
  const canEdit = admin.role !== "STAFF";
  const link = (change: Record<string, string>) => {
    const params = new URLSearchParams(Object.entries({ type, show, q, ...change }).filter(([, v]) => v));
    return `/admin/stock${params.size ? `?${params}` : ""}`;
  };
  const typeName = mains.find((m) => m.id === type)?.name;

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Total products" value={totals._count} sub={typeName ? `${typeTotals._count} in ${typeName}` : "All types"} />
        <Stat label="Total stocks" value={totals._sum.stock ?? 0} sub={typeName ? `${typeTotals._sum.stock ?? 0} in ${typeName}` : "Pieces in stock"} />
        <Stat label="Sold out" value={soldOut} sub={typeName ?? "All types"} href={link({ show: "out" })} />
        <Stat label="Low stock (1 or 0)" value={low} sub={typeName ?? "All types"} href={link({ show: "low" })} />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <Tabs
          items={[
            { href: link({ type: "" }), label: "All types", active: !type },
            ...mains.map((m) => ({ href: link({ type: m.id }), label: m.name, active: type === m.id })),
          ]}
        />
        <form className="mb-5 flex w-full gap-2 sm:w-auto">
          {type && <input type="hidden" name="type" value={type} />}
          <select name="show" defaultValue={show} aria-label="Show" className="field w-auto py-2">
            <option value="">All stock</option>
            <option value="low">Low stock</option>
            <option value="out">Sold out</option>
          </select>
          <input name="q" defaultValue={q} placeholder="Search name or SKU" className="field w-full py-2 sm:w-52" />
          <button className="btn-outline shrink-0 px-4 py-2 text-sm">Show</button>
        </form>
      </div>

      {products.length === 0 ? (
        <Empty>No products here.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={th}>Status</th>
                <th className={th}>Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className={td}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <span className="relative h-12 w-9 shrink-0 overflow-hidden rounded-lg bg-soft">
                        {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="36px" className="object-cover object-top" />}
                      </span>
                      <span>
                        <span className="block font-medium hover:underline">{p.name}</span>
                        <span className="text-xs text-muted">{p.sku}</span>
                      </span>
                    </Link>
                  </td>
                  <td className={td}>{p.category ? [p.category.parent?.name, p.category.name].filter(Boolean).join(" · ") : "—"}</td>
                  <td className={td}>
                    <ProductBadge status={p.status} />
                  </td>
                  <td className={td}>
                    {p.sizes.length > 0 ? (
                      <div className="space-y-2">
                        {p.sizes.map((z) => (
                          <div key={z.id} className="flex items-center gap-2">
                            <span className="w-14 shrink-0 text-xs font-medium">{z.label}</span>
                            <StockInput stock={z.stock} name={`${p.name}, size ${z.label}`} action={setSizeStock.bind(null, z.id)} disabled={!canEdit} />
                          </div>
                        ))}
                        <p className="text-xs text-muted">Total {p.stock}</p>
                      </div>
                    ) : (
                      <StockInput stock={p.stock} name={p.name} action={setStock.bind(null, p.id)} disabled={!canEdit} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, sub, href }: { label: string; value: number; sub: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted sm:text-sm">{sub}</p>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl bg-white p-4 transition-shadow hover:shadow-md sm:p-5">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl bg-white p-4 sm:p-5">{body}</div>
  );
}
