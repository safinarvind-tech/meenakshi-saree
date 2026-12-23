import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, BadgeCheck, Boxes, IndianRupee, Package, ShoppingCart } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { releaseAbandonedOrders } from "@/lib/orders";
import { formatDate, formatINR, orderNumber } from "@/lib/format";
import { resolveRange, type DateRange } from "@/lib/date-range";
import { Card, PageHeader, PaidTag, TableSkeleton } from "@/components/admin/ui";
import { LiveClock } from "@/components/admin/LiveClock";
import { RangePicker } from "@/components/admin/RangePicker";

export const metadata = { title: "Dashboard" };

type SP = Record<string, string | string[] | undefined>;

export default function DashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <PageHeader title="Dashboard">
        <LiveClock />
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Products that still exist (deleted ones are kept only for order history). */
const notDeleted = { status: { not: "ARCHIVED" as const } };
/** Only orders the shop has verified count: many people place orders, only some are real. */
const liveOrders = { status: { not: "CANCELLED" as const }, verifiedAt: { not: null } };

async function Dashboard({ searchParams }: { searchParams: Promise<SP> }) {
  const admin = await requireAdmin();
  await releaseAbandonedOrders();
  const sp = await searchParams;
  const ordersRange = resolveRange(sp.o, sp.oFrom, sp.oTo);
  const salesRange = resolveRange(sp.s, sp.sFrom, sp.sTo);
  const inRange = (r: DateRange) => ({ ...liveOrders, createdAt: { gte: r.start, lt: r.end } });

  const [orders, sales, totalProducts, stock, lowStock, recent, waiting] = await Promise.all([
    db.order.aggregate({ where: inRange(ordersRange), _count: true, _sum: { total: true } }),
    db.order.aggregate({ where: inRange(salesRange), _count: true, _sum: { total: true } }),
    db.product.count({ where: notDeleted }),
    db.product.aggregate({ where: notDeleted, _sum: { stock: true } }),
    db.product.findMany({ where: { status: "ACTIVE", stock: { lte: 1 } }, select: { id: true, name: true, stock: true }, take: 8 }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.order.count({ where: { status: { not: "CANCELLED" }, verifiedAt: null, createdAt: { gte: resolveRange("6m", "", "").start } } }),
  ]);

  // Each card keeps the other card's period in the URL
  const params = (r: DateRange, prefix: string) =>
    Object.fromEntries(
      Object.entries({ [prefix]: r.key, [`${prefix}From`]: r.key === "custom" ? r.from : "", [`${prefix}To`]: r.key === "custom" ? r.to : "" }).filter(
        ([, v]) => v,
      ),
    );
  const ordersLink = (r: DateRange) =>
    `/admin/orders?${new URLSearchParams({ range: r.key, ...(r.key === "custom" ? { from: r.from, to: r.to } : {}), v: "yes" })}`;
  const units = stock._sum.stock ?? 0;

  return (
    <>
      <p className="-mt-3 mb-6 text-muted">Welcome back, {admin.name.split(" ")[0]}.</p>
      {waiting > 0 && (
        <Link
          href="/admin/orders?range=6m&v=no"
          className="mb-4 flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
        >
          <BadgeCheck className="size-5 shrink-0" strokeWidth={1.6} />
          <span>
            <strong>
              {waiting} order{waiting === 1 ? "" : "s"} waiting to be verified.
            </strong>{" "}
            Orders and Sales below count only verified orders. Tap to see them →
          </span>
        </Link>
      )}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Orders"
          icon={ShoppingCart}
          value={String(orders._count)}
          sub={`Verified · ${formatINR(orders._sum.total ?? 0)} · ${ordersRange.label}`}
          href={ordersLink(ordersRange)}
          picker={
            <RangePicker
              label="Orders period"
              names={{ range: "o", from: "oFrom", to: "oTo" }}
              value={ordersRange.key}
              from={ordersRange.from}
              to={ordersRange.to}
              keep={params(salesRange, "s")}
            />
          }
        />
        <StatCard
          label="Sales"
          icon={IndianRupee}
          value={formatINR(sales._sum.total ?? 0)}
          sub={`${sales._count} verified order${sales._count === 1 ? "" : "s"} · ${salesRange.label}`}
          href={ordersLink(salesRange)}
          picker={
            <RangePicker
              label="Sales period"
              names={{ range: "s", from: "sFrom", to: "sTo" }}
              value={salesRange.key}
              from={salesRange.from}
              to={salesRange.to}
              keep={params(ordersRange, "o")}
            />
          }
        />
        <StatCard label="Total products" icon={Package} value={String(totalProducts)} sub="See stock management" href="/admin/stock" />
        <StatCard label="Total stocks" icon={Boxes} value={String(units)} sub={`Piece${units === 1 ? "" : "s"} in stock`} href="/admin/stock" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl">Recent orders</h2>
            <Link href="/admin/orders?range=6m" className="py-2.5 text-sm text-muted hover:text-ink">
              View all →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-muted">No orders yet. They&apos;ll appear here as soon as customers check out.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-4 py-3 text-sm hover:bg-mist/60">
                    <span className="min-w-0">
                      <span className="font-medium">{orderNumber(o.number)}</span> · {o.name}
                      <span className="block text-xs text-muted">{formatDate(o.createdAt)}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                      {formatINR(o.total)}
                      {o.verifiedAt && o.status !== "CANCELLED" && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <BadgeCheck className="size-4" /> Verified
                        </span>
                      )}
                      <PaidTag paid={o.paymentStatus === "PAID"} cancelled={o.status === "CANCELLED"} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 flex items-center gap-2 font-serif text-xl">
            <AlertTriangle className="size-5 text-danger" strokeWidth={1.6} /> Low stock
          </h2>
          {lowStock.length === 0 ? (
            <p className="text-sm text-muted">All active products have stock.</p>
          ) : (
            <ul className="text-sm">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <Link href={`/admin/products/${p.id}`} className="py-2.5 hover:underline">
                    {p.name}
                  </Link>
                  <span className={p.stock === 0 ? "text-danger" : "text-muted"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function StatCard({
  label,
  icon: Icon,
  value,
  sub,
  href,
  picker,
}: {
  label: string;
  icon: typeof Package;
  value: string;
  sub: string;
  href: string;
  picker?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-sm text-muted">
        {label} <Icon className="size-5 shrink-0 text-gold" strokeWidth={1.6} />
      </div>
      {picker && <div className="mt-2">{picker}</div>}
      <Link href={href} className="group mt-2 block sm:mt-3">
        <p className="truncate text-2xl font-semibold group-hover:underline sm:text-3xl">{value}</p>
        <p className="mt-1 text-xs text-muted sm:text-sm">{sub}</p>
      </Link>
    </div>
  );
}
