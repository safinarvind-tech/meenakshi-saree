import Link from "next/link";
import { Suspense } from "react";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { releaseAbandonedOrders } from "@/lib/orders";
import { formatDate, formatINR, orderNumber } from "@/lib/format";
import { resolveRange } from "@/lib/date-range";
import { findOrders, verifiedFilter, type VerifiedFilter } from "@/lib/order-list";
import { Empty, PageHeader, TableSkeleton, td, th } from "@/components/admin/ui";
import { RangePicker } from "@/components/admin/RangePicker";
import { DeliveryMark, PaymentMark, VerifyMark } from "@/components/admin/OrderMarks";
import { markDelivery, markPayment, setVerified } from "./actions";

export const metadata = { title: "Orders" };

type SP = Record<string, string | string[] | undefined>;

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" />
      <Suspense fallback={<TableSkeleton />}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrderList({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  await releaseAbandonedOrders();
  const sp = await searchParams;
  const range = resolveRange(sp.range, sp.from, sp.to);
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const v = verifiedFilter(sp.v);
  const orders = await findOrders(range, q, v);
  const periodParams = { range: range.key, ...(range.key === "custom" ? { from: range.from, to: range.to } : {}) };
  const vParam: Record<string, string> = v === "all" ? {} : { v };
  const exportHref = `/admin/orders/export?${new URLSearchParams({ ...periodParams, ...(q ? { q } : {}), ...vParam })}`;
  const filterHref = (to: VerifiedFilter) => `/admin/orders?${new URLSearchParams({ ...(q ? { q } : periodParams), ...(to === "all" ? {} : { v: to }) })}`;
  const total = orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-3">
          {q ? (
            <p className="text-sm">
              Results for “{q}” in all dates ·{" "}
              <Link href={`/admin/orders?${new URLSearchParams(periodParams)}`} className="text-plum underline">
                clear
              </Link>
            </p>
          ) : (
            <RangePicker label="Period" names={{ range: "range", from: "from", to: "to" }} value={range.key} from={range.from} to={range.to} keep={vParam} />
          )}
          <nav className="flex rounded-full bg-mist p-0.5 text-sm" aria-label="Show orders">
            {(
              [
                ["all", "All"],
                ["yes", "Verified"],
                ["no", "Not verified"],
              ] as const
            ).map(([key, label]) => (
              <Link
                key={key}
                href={filterHref(key)}
                aria-current={v === key ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 ${v === key ? "bg-white font-medium text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <p className="text-sm text-muted">
            {orders.length} order{orders.length === 1 ? "" : "s"} · {formatINR(total)}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <form className="min-w-0 flex-1 sm:flex-none">
            {!q && Object.entries(periodParams).map(([k, val]) => <input key={k} type="hidden" name={k} value={val} />)}
            {v !== "all" && <input type="hidden" name="v" value={v} />}
            <input name="q" defaultValue={q} placeholder="Order no., phone or name" className="field w-full py-2 sm:w-60" aria-label="Search orders" />
          </form>
          <a href={exportHref} className="btn-outline shrink-0 px-4 py-2 text-sm" download>
            <Download className="size-4" /> Download Excel
          </a>
        </div>
      </div>

      {orders.length === 0 ? (
        <Empty>
          {v === "no" && !q
            ? "Every order in this period is verified."
            : q
              ? "No orders match that search."
              : `No orders for ${range.label.toLowerCase()}. Choose a longer period above.`}
        </Empty>
      ) : (
        <>
          {/* Phones */}
          <ul className="divide-y divide-line/60 rounded-2xl bg-white md:hidden">
            {orders.map((o) => {
              const cancelled = o.status === "CANCELLED";
              return (
                <li key={o.id} className="space-y-3 p-4">
                  <Link href={`/admin/orders/${o.id}`} className="block">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium">
                        {orderNumber(o.number)}
                        {cancelled && <span className="ml-2 text-xs font-normal text-muted">Cancelled</span>}
                      </span>
                      <span className="font-medium">{formatINR(o.total)}</span>
                    </div>
                    <p className="mt-1 truncate text-sm">
                      {o.name} <span className="text-muted">· {o.phone}</span>
                    </p>
                    <p className="text-xs text-muted">{formatDate(o.createdAt)}</p>
                  </Link>
                  <VerifyMark action={setVerified.bind(null, o.id)} verified={Boolean(o.verifiedAt)} cancelled={cancelled} compact />
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="mb-1 text-muted">Payment</p>
                      <PaymentMark
                        action={markPayment.bind(null, o.id)}
                        received={o.paymentStatus === "PAID"}
                        mode={o.paymentMode}
                        online={Boolean(o.razorpayPaymentId)}
                        cancelled={cancelled}
                        compact
                      />
                      {o.paymentReceivedAt && <p className="mt-1 text-muted">{formatDate(o.paymentReceivedAt)}</p>}
                    </div>
                    <div>
                      <p className="mb-1 text-muted">Delivered</p>
                      <DeliveryMark action={markDelivery.bind(null, o.id)} delivered={Boolean(o.deliveredAt)} cancelled={cancelled} />
                      {o.deliveredAt && <p className="mt-1 text-muted">{formatDate(o.deliveredAt)}</p>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Larger screens */}
          <div className="hidden rounded-2xl bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1160px] text-sm">
                <thead className="border-b border-line">
                  <tr>
                    <th className={th}>Order</th>
                    <th className={th}>Date</th>
                    <th className={th}>Verified</th>
                    <th className={th}>Customer</th>
                    <th className={th}>Total</th>
                    <th className={th}>Payment</th>
                    <th className={th}>Payment date</th>
                    <th className={th}>Delivery</th>
                    <th className={th}>Delivery date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {orders.map((o) => {
                    const cancelled = o.status === "CANCELLED";
                    return (
                      <tr key={o.id} className={cancelled ? "text-muted" : "hover:bg-mist/40"}>
                        <td className={td}>
                          <Link href={`/admin/orders/${o.id}`} className="font-medium text-ink hover:underline">
                            {orderNumber(o.number)}
                          </Link>
                          <span className="block text-xs text-muted">
                            {o._count.items} item{o._count.items > 1 ? "s" : ""}
                            {cancelled && " · cancelled"}
                          </span>
                        </td>
                        <td className={td}>{formatDate(o.createdAt)}</td>
                        <td className={td}>
                          <VerifyMark action={setVerified.bind(null, o.id)} verified={Boolean(o.verifiedAt)} cancelled={cancelled} compact />
                        </td>
                        <td className={td}>
                          {o.name}
                          <span className="block text-xs text-muted">{o.phone}</span>
                        </td>
                        <td className={td}>
                          {formatINR(o.total)}
                          <span className="block text-xs text-muted">
                            {o.paymentMethod === "COD" ? "Cash on delivery" : o.paymentMethod === "WHATSAPP" ? "WhatsApp order" : "Online"}
                          </span>
                        </td>
                        <td className={td}>
                          <PaymentMark
                            action={markPayment.bind(null, o.id)}
                            received={o.paymentStatus === "PAID"}
                            mode={o.paymentMode}
                            online={Boolean(o.razorpayPaymentId)}
                            cancelled={cancelled}
                            compact
                          />
                        </td>
                        <td className={td}>
                          {o.paymentReceivedAt ? (
                            <>
                              {formatDate(o.paymentReceivedAt)}
                              {o.paymentMode && <span className="block text-xs text-muted">{o.paymentMode}</span>}
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className={td}>
                          <DeliveryMark action={markDelivery.bind(null, o.id)} delivered={Boolean(o.deliveredAt)} cancelled={cancelled} />
                        </td>
                        <td className={td}>{o.deliveredAt ? formatDate(o.deliveredAt) : <span className="text-muted">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
