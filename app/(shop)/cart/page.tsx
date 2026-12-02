import type { Metadata } from "next";
import { CartView } from "@/components/shop/CartView";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="wrap mt-6 sm:mt-10">
      <h1 className="h-display mb-5 text-3xl sm:mb-8 sm:text-5xl">
        Your bag
      </h1>
      <CartView />
    </div>
  );
}
