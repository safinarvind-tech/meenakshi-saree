import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FileDown, MessageCircle, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, orderNumber } from "@/lib/format";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { OrderBill } from "@/components/admin/OrderBill";
import { DeliveryMark, PaymentMark, VerifyMark } from "@/components/admin/OrderMarks";
import { markDelivery, markPayment, setVerified } from "../actions";
import { paymentMethodLabel } from "@/lib/payment-modes";

export const metadata = { title: "Order" };

export default function OrderDetailPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();
  const waNumber = `91${order.phone}`;
  const cancelled = order.status === "CANCELLED";
  const history = (order.adminNote ?? "").split("\n").filter(Boolean);

  return (
    <>
      <PageHeader
        title={`Order ${orderNumber(order.number)}`}
        action={
          <a href={`/admin/invoice/${order.id}`} target="_blank" className="btn-primary">
            <FileDown className="size-4" /> Download invoice
          </a>
        }
      >
        <Link href="/admin/orders" className="hover:underline">
          ← All orders
        </Link>{" "}
        · Placed {formatDate(order.createdAt)}
      </PageHeader>

      {cancelled && <p className="mb-5 rounded-2xl bg-stone-200 px-4 py-3 text-sm text-stone-700">This order was cancelled. Its stock was put back.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-serif text-xl">Bill</h2>
            <OrderBill order={order} items={order.items} />
          </Card>

          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
              <h2 className="mb-3 font-serif text-lg">Customer</h2>
              <p className="font-medium">{order.name}</p>
              <p className="text-sm text-muted">{order.phone}</p>
              {order.email && <p className="text-sm text-muted">{order.email}</p>}
              <div className="mt-4 flex gap-2">
                <a href={`tel:+${waNumber}`} className="btn-outline px-4 py-2 text-sm">
                  <Phone className="size-4" /> Call
                </a>
                <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="btn-outline px-4 py-2 text-sm">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </div>
            </Card>
            <Card>
              <h2 className="mb-3 font-serif text-lg">Ship to</h2>
              <p className="text-sm leading-relaxed">
                {order.name}
                <br />
                {order.addressLine1}
                <br />
                {order.addressLine2 && (
                  <>
                    {order.addressLine2}
                    <br />
                  </>
                )}
                {order.city}, {order.state} – {order.pincode}
                <br />
                Phone: {order.phone}
              </p>
            </Card>
          </div>

          {order.customerNote && (
            <Card>
              <h2 className="mb-2 font-serif text-lg">Customer note</h2>
              <p className="text-sm whitespace-pre-line">{order.customerNote}</p>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className={order.verifiedAt && !cancelled ? "ring-2 ring-emerald-500" : ""}>
            <h2 className="mb-3 font-serif text-lg">Verification</h2>
            <VerifyMark action={setVerified.bind(null, order.id)} verified={Boolean(order.verifiedAt)} cancelled={cancelled} />
            <p className="mt-3 text-xs text-muted">
              {order.verifiedAt
                ? `Verified by ${order.verifiedBy ?? "the shop"} on ${formatDate(order.verifiedAt)}.`
                : "Call or WhatsApp the customer to confirm the order is genuine, then verify it. Only verified orders count in the dashboard figures. Marking the payment received or the parcel delivered also verifies it."}
            </p>
          </Card>

          <Card>
            <h2 className="mb-3 font-serif text-lg">Payment</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted">Chosen at checkout</dt>
                <dd>{paymentMethodLabel(order.paymentMethod)}</dd>
              </div>
              <div>
                <dt className="mb-1 text-muted">Payment</dt>
                <dd>
                  <PaymentMark
                    action={markPayment.bind(null, order.id)}
                    received={order.paymentStatus === "PAID"}
                    mode={order.paymentMode}
                    online={Boolean(order.razorpayPaymentId)}
                    cancelled={cancelled}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Mode of payment</dt>
                <dd>{order.paymentMode ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Received on</dt>
                <dd>{order.paymentReceivedAt ? formatDate(order.paymentReceivedAt) : "—"}</dd>
              </div>
              {order.razorpayPaymentId && (
                <div>
                  <dt className="text-muted">Razorpay payment ID</dt>
                  <dd className="break-all">{order.razorpayPaymentId}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card>
            <h2 className="mb-3 font-serif text-lg">Delivery</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="mb-1 text-muted">Delivered</dt>
                <dd>
                  <DeliveryMark action={markDelivery.bind(null, order.id)} delivered={Boolean(order.deliveredAt)} cancelled={cancelled} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Delivered on</dt>
                <dd>{order.deliveredAt ? formatDate(order.deliveredAt) : "—"}</dd>
              </div>
              {(order.courier || order.trackingNumber) && (
                <div>
                  <dt className="text-muted">Courier</dt>
                  <dd>{[order.courier, order.trackingNumber].filter(Boolean).join(" · ")}</dd>
                </div>
              )}
            </dl>
          </Card>

          {history.length > 0 && (
            <Card>
              <h2 className="mb-2 font-serif text-lg">History</h2>
              <p className="mb-3 text-xs text-muted">Every change is recorded with who made it and when.</p>
              <ul className="space-y-2 text-sm">
                {history.map((line, i) => (
                  <li key={i} className="border-l-2 border-line pl-3">
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
