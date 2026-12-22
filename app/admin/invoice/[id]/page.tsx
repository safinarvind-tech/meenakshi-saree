import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getStoreInfo, prettyPhone } from "@/lib/store";
import { formatDate, orderNumber } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { OrderBill } from "@/components/admin/OrderBill";
import { PrintButton } from "@/components/admin/PrintButton";
import { paymentMethodLabel } from "@/lib/payment-modes";

export const metadata: Metadata = { title: { absolute: "Invoice" }, robots: { index: false } };

/** A printable invoice for one order. "Download PDF" opens the print window, where it can be saved as a PDF. */
export default function InvoicePage({ params }: PageProps<"/admin/invoice/[id]">) {
  return (
    <main className="min-h-screen bg-mist py-6 print:bg-white print:py-0">
      <Suspense fallback={<div className="mx-auto h-[800px] max-w-3xl animate-pulse rounded-2xl bg-white" />}>
        <Invoice params={params} />
      </Suspense>
    </main>
  );
}

async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [order, store] = await Promise.all([db.order.findUnique({ where: { id }, include: { items: true } }), getStoreInfo()]);
  if (!order) notFound();
  const no = orderNumber(order.number);

  return (
    <>
      {/* Saved PDFs take their file name from the page title */}
      <title>{`Invoice ${no} · Sri Meenakshi Silk House`}</title>
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-3 px-4 print:hidden">
        <Link href={`/admin/orders/${order.id}`} className="text-sm text-muted hover:underline">
          ← Back to order
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-6 text-ink sm:p-10 print:max-w-none print:rounded-none print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <div className="inline-flex rounded-lg bg-plum px-3 py-2 print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
              <Logo small />
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{store.address}</p>
            <p className="text-sm text-muted">Phone: {prettyPhone(store.phone)}</p>
          </div>
          <div className="text-right">
            <h1 className="font-serif text-3xl">Invoice</h1>
            <p className="mt-2 text-sm">
              Invoice no. <strong>{no}</strong>
            </p>
            <p className="text-sm">Date: {formatDate(order.createdAt)}</p>
            {order.status === "CANCELLED" && <p className="mt-1 text-sm font-semibold text-danger">CANCELLED</p>}
          </div>
        </header>

        <section className="grid gap-6 border-b border-line py-6 text-sm sm:grid-cols-2">
          <div>
            <h2 className="mb-1 text-xs tracking-wide text-muted uppercase">Billed to</h2>
            <p className="font-medium">{order.name}</p>
            <p>{order.phone}</p>
            {order.email && <p>{order.email}</p>}
          </div>
          <div>
            <h2 className="mb-1 text-xs tracking-wide text-muted uppercase">Ship to</h2>
            <p className="leading-relaxed">
              {order.addressLine1}
              {order.addressLine2 && (
                <>
                  <br />
                  {order.addressLine2}
                </>
              )}
              <br />
              {order.city}, {order.state} – {order.pincode}
            </p>
          </div>
        </section>

        <section className="py-6">
          <OrderBill order={order} items={order.items} />
        </section>

        <section className="grid gap-4 border-t border-line pt-6 text-sm sm:grid-cols-3">
          <div>
            <h2 className="mb-1 text-xs tracking-wide text-muted uppercase">Payment</h2>
            <p>{paymentMethodLabel(order.paymentMethod)}</p>
          </div>
          <div>
            <h2 className="mb-1 text-xs tracking-wide text-muted uppercase">Mode of payment</h2>
            <p>{order.paymentStatus === "PAID" ? (order.paymentMode ?? "Received") : "Not received yet"}</p>
          </div>
          <div>
            <h2 className="mb-1 text-xs tracking-wide text-muted uppercase">Paid on</h2>
            <p>{order.paymentReceivedAt ? formatDate(order.paymentReceivedAt) : "—"}</p>
          </div>
        </section>

        <footer className="mt-10 border-t border-line pt-4 text-center text-xs text-muted">
          Thank you for shopping with Sri Meenakshi Silk House, Mylapore, since 1972. Prices are inclusive of all taxes.
        </footer>
      </article>
    </>
  );
}
