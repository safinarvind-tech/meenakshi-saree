import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { INDIAN_STATES } from "@/lib/orders";
import { razorpayEnabled } from "@/lib/razorpay";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

// Payment keys are read at request time, so they can be added on the server without a rebuild.
async function CheckoutWithConfig() {
  await connection();
  return <CheckoutForm states={INDIAN_STATES} onlineEnabled={razorpayEnabled()} />;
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
