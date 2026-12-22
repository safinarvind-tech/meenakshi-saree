import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { INDIAN_STATES } from "@/lib/orders";
import { razorpayEnabled } from "@/lib/razorpay";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/customer-session";
import { getStoreInfo } from "@/lib/store";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

// Payment keys are read at request time, so they can be added on the server without a rebuild.
async function CheckoutWithConfig() {
  await connection();
  const c = await getCustomer();
  // Signed in: fill in their details and the address from their last order
  const last = c
    ? await db.order.findFirst({
        where: { customerId: c.id, placedSignedIn: true },
        orderBy: { createdAt: "desc" },
        select: { phone: true, addressLine1: true, addressLine2: true, city: true, state: true, pincode: true },
      })
    : null;
  const account = c
    ? {
        name: c.name ?? "",
        phone: last?.phone ?? c.phone,
        email: c.email ?? "",
        line1: last?.addressLine1 ?? "",
        line2: last?.addressLine2 ?? "",
        city: last?.city ?? "",
        state: last?.state ?? "",
        pincode: last?.pincode ?? "",
      }
    : null;
  const { codEnabled } = await getStoreInfo();
  return <CheckoutForm states={INDIAN_STATES} onlineEnabled={razorpayEnabled()} codEnabled={codEnabled} account={account} />;
}

export default function CheckoutPage() {
  return (
    <div className="wrap mt-6 sm:mt-10">
      <h1 className="h-display mb-5 text-3xl sm:mb-8 sm:text-5xl">Checkout</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <CheckoutWithConfig />
      </Suspense>
    </div>
  );
}
