import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BadgeCheck, CheckCircle2, Clock } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatINR, orderNumber } from "@/lib/format";
import { getStoreInfo, upiHref, whatsappHref } from "@/lib/store";
import { WhatsAppIcon } from "@/components/shop/SocialIcons";
import { CopyText } from "@/components/shop/CopyText";
import { itemChoices } from "@/lib/sizes";

type OrderForMessage = {
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  shippingFee: number;
  discount: number;
  couponCode: string | null;
  total: number;
  customerNote: string | null;
  createdAt: Date;
  items: { name: string; quantity: number; unitPrice: number; size: string | null; blouseOption: string | null; addOns: string[] }[];
};

/**
 * The message the customer sends to the shop's WhatsApp: everything needed to confirm the order,
 * laid out with WhatsApp's *bold* so it reads cleanly on a phone.
 */
function whatsappOrderText(o: OrderForMessage, number: string, hasUpi: boolean) {
  const items = o.items.flatMap((i, n) => {
    const details = [itemChoices(i).replaceAll(" · ", ", "), `Qty ${i.quantity}`, formatINR(i.unitPrice * i.quantity)].filter(Boolean).join(" · ");
    return [`${n + 1}. ${i.name}`, `     ${details}`];
  });
  return [
    `Hello Sri Meenakshi Silk House 🙏`,
    ``,
    `I have placed an order on your website and would like to confirm it.`,
    ``,
    `🧾 *Order ${number}*`,
    `Placed on ${formatDate(o.createdAt)}`,
    ``,
    `🛍️ *Items*`,
    ...items,
    ``,
    `Subtotal: ${formatINR(o.subtotal)}`,
    o.discount > 0 ? `Discount${o.couponCode ? ` (${o.couponCode})` : ""}: − ${formatINR(o.discount)}` : null,
    `Shipping: ${o.shippingFee ? formatINR(o.shippingFee) : "Free"}`,
    `*Total payable: ${formatINR(o.total)}*`,
    ``,
    `📦 *Delivery details*`,
    o.name,
    `📞 ${o.phone}`,
    o.addressLine1,
    o.addressLine2 || null,
    `${o.city}, ${o.state} – ${o.pincode}`,
    ...(o.customerNote ? [``, `📝 *Note:* ${o.customerNote}`] : []),
    ``,
    hasUpi
      ? `Kindly confirm my order. I will make the payment by UPI and share the screenshot here.`
      : `Kindly confirm the availability of my order and share the payment details.`,
    ``,
    `Thank you,`,
    o.name,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <div className="mx-auto mt-6 max-w-3xl px-3 sm:mt-10 sm:px-4">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <OrderDetails params={params} />
      </Suspense>
    </div>
  );
}

// The order id is a long random id, so only the person who placed the order has the link.
async function OrderDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();

  const paid = order.paymentStatus === "PAID";
  const cancelled = order.status === "CANCELLED";
  const awaitingOnline = order.paymentMethod === "RAZORPAY" && !paid && !cancelled;
  const whatsappToSend = order.paymentMethod === "WHATSAPP" && !paid && !cancelled;
  const store = await getStoreInfo();
  const number = orderNumber(order.number);

  return (
    <div className="rounded-2xl bg-white p-6 sm:p-10">
      <div className="text-center">
        {awaitingOnline || whatsappToSend ? (
          <Clock className="mx-auto size-12 text-gold" strokeWidth={1.4} />
        ) : (
          <CheckCircle2 className="mx-auto size-12 text-plum" strokeWidth={1.4} />
        )}
        <h1 className="h-display mt-4 text-3xl sm:text-4xl">
          {cancelled ? (
            "Order cancelled"
          ) : awaitingOnline ? (
            "Awaiting payment"
          ) : whatsappToSend ? (
            <>One last step, {order.name.split(" ")[0]}</>
          ) : (
            <>Thank you, {order.name.split(" ")[0]}</>
          )}
        </h1>
        <p className="mt-3 text-muted">
          Order <b className="text-ink">{number}</b> · {formatDate(order.createdAt)}
        </p>
        {order.verifiedAt && !cancelled && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">
            <BadgeCheck className="size-4" /> Confirmed by the shop
          </p>
        )}
        <p className="mx-auto mt-4 max-w-md leading-relaxed">
          {cancelled
            ? "This order was cancelled. If you paid, the amount will be refunded to your original payment method."
            : order.paymentMethod === "COD"
              ? "We'll call you on " + order.phone + " to confirm your order before we ship it."
              : whatsappToSend
                ? "Your order is saved and your saree is reserved. Send it to us on WhatsApp so we can confirm it and share the payment details."
                : paid
                  ? "Your payment was received. We'll send updates on WhatsApp as your saree is packed and shipped."
                  : "We haven't received confirmation of your payment yet. This page will update once it arrives."}
        </p>
      </div>

      {whatsappToSend && (
        <div className="mx-auto mt-8 max-w-md space-y-4 rounded-2xl bg-mist p-5 text-center sm:p-6">
          <a
            href={whatsappHref(store.whatsapp, whatsappOrderText(order, number, Boolean(store.upiId)))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1f8f4e] px-6 py-4 text-base font-medium text-white hover:bg-[#187341]"
          >
            <WhatsAppIcon className="size-5" /> Send order on WhatsApp
          </a>
          <p className="text-sm text-muted">Opens WhatsApp with your order details filled in. Just press send.</p>
          {store.upiId && (
            <div className="space-y-3 border-t border-line pt-4">
              <p className="font-medium">Ready to pay? {formatINR(order.total)}</p>
              <a href={upiHref(store.upiId, order.total / 100, `Order ${number}`)} className="btn-outline w-full sm:hidden">
                Pay by UPI app
              </a>
              <p className="text-sm text-muted">Or pay to our UPI ID from any app:</p>
              <CopyText value={store.upiId} label="UPI ID" />
              <p className="text-xs text-muted">Please send the payment screenshot on WhatsApp with your order number {number}.</p>
            </div>
          )}
        </div>
      )}

      <ul className="mt-10 divide-y divide-line border-y border-line">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-4 py-4">
            <span className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-soft">
              {item.image && <Image src={item.image} alt="" fill sizes="80px" className="object-cover object-top" />}
            </span>
            <div className="flex-1">
              <p className="font-serif text-lg">{item.name}</p>
              <p className="text-sm text-muted">{[itemChoices(item), `Qty ${item.quantity}`].filter(Boolean).join(" · ")}</p>
            </div>
            <span>{formatINR(item.unitPrice * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <dl className="mt-6 ml-auto max-w-xs space-y-2 text-base">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd>{formatINR(order.subtotal)}</dd>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted">Discount ({order.couponCode})</dt>
            <dd>− {formatINR(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">Shipping</dt>
          <dd>{order.shippingFee ? formatINR(order.shippingFee) : "Free"}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-2 text-lg font-medium">
          <dt>Total</dt>
          <dd>{formatINR(order.total)}</dd>
        </div>
        <div className="flex justify-between text-sm">
          <dt className="text-muted">Payment</dt>
          <dd>
            {paid
              ? "Paid"
              : order.paymentMethod === "COD"
                ? "Cash on Delivery"
                : order.paymentMethod === "WHATSAPP"
                  ? "On WhatsApp (pending)"
                  : "Online (pending)"}
          </dd>
        </div>
      </dl>

      <div className="mt-8 rounded-2xl bg-mist p-5 text-base">
        <p className="mb-1 font-medium">Delivering to</p>
        <p className="text-muted">
          {order.name}, {order.addressLine1}
          {order.addressLine2 ? `, ${order.addressLine2}` : ""}, {order.city}, {order.state} – {order.pincode}
        </p>
      </div>

      <div className="mt-8 text-center">
        <Link href="/shop" className="btn-primary">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
