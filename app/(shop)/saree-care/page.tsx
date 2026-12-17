import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportPage, SupportSkeleton } from "@/components/shop/SupportPage";

export const metadata: Metadata = { title: "Saree care", description: "How to care for your silk saree so it lasts for generations." };

/** Text is edited in Admin → Customer support. */
export default function SareeCarePage() {
  return (
    <Suspense fallback={<SupportSkeleton />}>
      <SupportPage page="saree-care" />
    </Suspense>
  );
}
