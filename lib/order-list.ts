import { db } from "@/lib/db";
import type { DateRange } from "@/lib/date-range";
import type { Prisma } from "@/generated/prisma/client";

/** Which orders to show: all, only those the shop has verified, or those still waiting to be verified. */
export type VerifiedFilter = "all" | "yes" | "no";
export const verifiedFilter = (v: unknown): VerifiedFilter => (v === "yes" || v === "no" ? v : "all");

/**
 * Orders for the admin list and the Excel download.
 * A search (order number, phone or name) looks through all dates; otherwise the chosen period is used.
 */
export function findOrders(range: DateRange, q: string, verified: VerifiedFilter = "all") {
  const numberMatch = q.toUpperCase().replace(/^SM0*/, "");
  const where: Prisma.OrderWhereInput = q
    ? {
        OR: [
          ...(/^\d+$/.test(numberMatch) ? [{ number: Number(numberMatch) }] : []),
          { phone: { contains: q.replace(/\D/g, "") || q } },
          { name: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : { createdAt: { gte: range.start, lt: range.end } };
  if (verified === "yes") where.verifiedAt = { not: null };
  // Waiting to be verified: cancelled orders are left out, there is nothing to verify
  if (verified === "no") Object.assign(where, { verifiedAt: null, status: { not: "CANCELLED" } });
  return db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 2000, include: { _count: { select: { items: true } } } });
}
