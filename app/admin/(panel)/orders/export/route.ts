import type { NextRequest } from "next/server";
import { getAdmin } from "@/lib/session";
import { resolveRange } from "@/lib/date-range";
import { findOrders, verifiedFilter } from "@/lib/order-list";
import { formatDate, orderNumber } from "@/lib/format";
import { buildXlsx } from "@/lib/xlsx";
import { paymentMethodLabel } from "@/lib/payment-modes";

/** The orders table, as shown in Admin → Orders for the chosen period, as an Excel file. */
export async function GET(req: NextRequest) {
  const admin = await getAdmin();
  if (!admin) return new Response("Please sign in to the admin.", { status: 401 });
  const sp = req.nextUrl.searchParams;
  const range = resolveRange(sp.get("range"), sp.get("from"), sp.get("to"));
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const v = verifiedFilter(sp.get("v"));
  const orders = await findOrders(range, q, v);

  const header = [
    "Order",
    "Date",
    "Verified",
    "Customer",
    "Phone",
    "Items",
    "Total (₹)",
    "Payment method",
    "Payment",
    "Payment mode",
    "Payment date",
    "Delivered",
    "Delivery date",
    "Order cancelled",
  ];
  const rows = orders.map((o) => [
    orderNumber(o.number),
    formatDate(o.createdAt),
    o.verifiedAt ? "Yes" : "No",
    o.name,
    o.phone,
    o._count.items,
    o.total / 100,
    paymentMethodLabel(o.paymentMethod),
    o.paymentStatus === "PAID" ? "Received" : "Not received",
    o.paymentMode ?? "",
    o.paymentReceivedAt ? formatDate(o.paymentReceivedAt) : "",
    o.deliveredAt ? "Yes" : "No",
    o.deliveredAt ? formatDate(o.deliveredAt) : "",
    o.status === "CANCELLED" ? "Yes" : "",
  ]);
  const file = buildXlsx("Orders", header, rows, [12, 22, 10, 24, 14, 8, 12, 18, 14, 18, 22, 11, 22, 15]);
  const name = q
    ? `orders-search-${q.replace(/[^\w-]+/g, "-").slice(0, 30)}`
    : `orders-${range.from}${range.to !== range.from ? `-to-${range.to}` : ""}${v === "yes" ? "-verified" : v === "no" ? "-not-verified" : ""}`;

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
