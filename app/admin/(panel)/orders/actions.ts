"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { PAYMENT_MODES } from "@/lib/payment-modes";

export type MarkState = { ok?: boolean; error?: string };

/** "2026-12-18T15:10" typed in the admin, read as Indian time. */
const istDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Enter the date and time.")
  .transform((v) => new Date(`${v}:00+05:30`))
  .refine((d) => !Number.isNaN(d.getTime()), "Enter a valid date and time.");

const paymentSchema = z.discriminatedUnion("received", [
  z.object({ received: z.literal("yes"), mode: z.enum(PAYMENT_MODES, { error: "Choose how the payment was made." }), at: istDateTime }),
  z.object({ received: z.literal("no") }),
]);
const deliverySchema = z.discriminatedUnion("delivered", [
  z.object({ delivered: z.literal("yes"), at: istDateTime }),
  z.object({ delivered: z.literal("no") }),
]);

/** Every change is written to the order's history with who made it and when, so the records can be trusted later. */
const logLine = (text: string, by: string) => `${formatDate(new Date())} · ${by}: ${text}`;
const appendLog = (note: string | null, line: string) => [note, line].filter(Boolean).join("\n");

function checkTime(at: Date, placed: Date) {
  if (at.getTime() > Date.now() + 5 * 60 * 1000) return "The date and time can't be in the future.";
  if (at.getTime() < placed.getTime() - 60 * 1000) return `The date and time can't be before the order was placed (${formatDate(placed)}).`;
  return null;
}

function refresh(orderId: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
}

export async function markPayment(orderId: string, _prev: MarkState, formData: FormData): Promise<MarkState> {
  const admin = await requireAdmin();
  const parsed = paymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { error: "Order not found." };
  if (order.status === "CANCELLED") return { error: "This order is cancelled." };
  const d = parsed.data;

  if (d.received === "yes") {
    const bad = checkTime(d.at, order.createdAt);
    if (bad) return { error: bad };
    await db.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: "PAID",
        paymentMode: d.mode,
        paymentReceivedAt: d.at,
        status: order.status === "PENDING" ? "CONFIRMED" : order.status,
        // Money in hand means the order is real
        ...(order.verifiedAt ? {} : { verifiedAt: new Date(), verifiedBy: admin.name }),
        adminNote: appendLog(order.adminNote, logLine(`Payment received · ${d.mode} · ${formatDate(d.at)}`, admin.name)),
      },
    });
  } else {
    // Online payments are confirmed by Razorpay itself and can't be undone here
    if (order.razorpayPaymentId) return { error: "This was paid online through Razorpay, so it stays marked as received." };
    if (order.paymentStatus !== "PAID") return { ok: true };
    await db.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: "PENDING",
        paymentMode: null,
        paymentReceivedAt: null,
        status: order.status === "CONFIRMED" ? "PENDING" : order.status,
        adminNote: appendLog(order.adminNote, logLine("Payment changed to not received", admin.name)),
      },
    });
  }
  refresh(orderId);
  return { ok: true };
}

/** Verified = the shop has spoken to the customer and the order is real. Only verified orders count in the dashboard figures. */
export async function setVerified(orderId: string, _prev: MarkState, formData: FormData): Promise<MarkState> {
  const admin = await requireAdmin();
  const verified = formData.get("verified") === "yes";
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { error: "Order not found." };
  if (verified && order.status === "CANCELLED") return { error: "This order is cancelled." };
  if (verified === Boolean(order.verifiedAt)) return { ok: true };
  await db.order.update({
    where: { id: orderId },
    data: verified
      ? { verifiedAt: new Date(), verifiedBy: admin.name, adminNote: appendLog(order.adminNote, logLine("Order verified", admin.name)) }
      : { verifiedAt: null, verifiedBy: null, adminNote: appendLog(order.adminNote, logLine("Changed to not verified", admin.name)) },
  });
  refresh(orderId);
  return { ok: true };
}

export async function markDelivery(orderId: string, _prev: MarkState, formData: FormData): Promise<MarkState> {
  const admin = await requireAdmin();
  const parsed = deliverySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { error: "Order not found." };
  if (order.status === "CANCELLED") return { error: "This order is cancelled." };
  const d = parsed.data;

  if (d.delivered === "yes") {
    const bad = checkTime(d.at, order.createdAt);
    if (bad) return { error: bad };
    await db.order.update({
      where: { id: orderId },
      data: {
        deliveredAt: d.at,
        status: "DELIVERED",
        ...(order.verifiedAt ? {} : { verifiedAt: new Date(), verifiedBy: admin.name }),
        adminNote: appendLog(order.adminNote, logLine(`Delivered · ${formatDate(d.at)}`, admin.name)),
      },
    });
  } else {
    if (!order.deliveredAt && order.status !== "DELIVERED") return { ok: true };
    await db.order.update({
      where: { id: orderId },
      data: {
        deliveredAt: null,
        status: order.paymentStatus === "PAID" ? "CONFIRMED" : "PENDING",
        adminNote: appendLog(order.adminNote, logLine("Delivery changed to not delivered", admin.name)),
      },
    });
  }
  refresh(orderId);
  return { ok: true };
}
