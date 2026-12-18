import { formatINR } from "@/lib/format";
import type { Order, OrderItem } from "@/generated/prisma/client";

/**
 * The itemised bill: what each piece is, its type, options, quantity and amount,
 * then subtotal, discount, shipping charges and total. Used on the order page and the invoice.
 */
export function OrderBill({ order, items }: { order: Order; items: OrderItem[] }) {
  const pieces = items.reduce((n, i) => n + i.quantity, 0);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
            <th className="py-2 pr-3 font-medium">#</th>
            <th className="py-2 pr-3 font-medium">Item</th>
            <th className="py-2 pr-3 text-right font-medium">Qty</th>
            <th className="py-2 pr-3 text-right font-medium">Rate</th>
            <th className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {items.map((item, i) => (
            <tr key={item.id} className="align-top">
              <td className="py-3 pr-3 text-muted">{i + 1}</td>
              <td className="py-3 pr-3">
                <p className="font-medium">{item.name}</p>
                <p className="text-muted">
                  {item.category ? `${item.category} · ` : ""}SKU {item.sku}
                </p>
                {(item.blouseOption || item.addOns.length > 0) && (
                  <p className="text-muted">{[item.blouseOption, ...item.addOns].filter(Boolean).join(" · ")}</p>
                )}
              </td>
              <td className="py-3 pr-3 text-right">{item.quantity}</td>
              <td className="py-3 pr-3 text-right whitespace-nowrap">{formatINR(item.unitPrice)}</td>
              <td className="py-3 text-right whitespace-nowrap">{formatINR(item.unitPrice * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-3 ml-auto max-w-xs space-y-1.5 border-t border-line pt-3 text-sm">
        <div className="flex justify-between gap-6">
          <dt className="text-muted">
            Subtotal ({pieces} piece{pieces === 1 ? "" : "s"})
          </dt>
          <dd>{formatINR(order.subtotal)}</dd>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
            <dd>− {formatINR(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-6">
          <dt className="font-medium">Shipping charges</dt>
          <dd className="font-medium">{order.shippingFee > 0 ? formatINR(order.shippingFee) : "Free"}</dd>
        </div>
        <div className="flex justify-between gap-6 border-t border-line pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatINR(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
