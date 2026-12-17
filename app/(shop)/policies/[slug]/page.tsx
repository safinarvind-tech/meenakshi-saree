import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SupportPage, SupportSkeleton } from "@/components/shop/SupportPage";
import { SUPPORT_PAGES } from "@/lib/pages";

// Text is edited in Admin → Customer support.
// Razorpay requires Shipping, Refund, Privacy and Terms pages before it activates the account.
const POLICIES = ["shipping", "returns", "privacy", "terms"] as const;
type Slug = (typeof POLICIES)[number];
const isPolicy = (s: string): s is Slug => (POLICIES as readonly string[]).includes(s);

export function generateStaticParams() {
  return POLICIES.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: isPolicy(slug) ? SUPPORT_PAGES[slug].label : "Policy" };
}

// The slug is checked before anything streams, so unknown addresses get a real 404.
export default async function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  const { slug } = await params;
  if (!isPolicy(slug)) notFound();
  return (
    <Suspense fallback={<SupportSkeleton />}>
      <SupportPage page={slug} />
    </Suspense>
  );
}
