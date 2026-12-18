import { db } from "@/lib/db";
import type { DateRange } from "@/lib/date-range";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Orders for the admin list and the Excel download.
 * A search (order number, phone or name) looks through all dates; otherwise the chosen period is used.
 */
export function findOrders(range: DateRange, q: string) {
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
  return db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 2000, include: { _count: { select: { items: true } } } });
}
