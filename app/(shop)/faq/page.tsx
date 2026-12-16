import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronDown } from "lucide-react";
import { getStoreInfo, prettyPhone, telHref, whatsappHref } from "@/lib/store";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Pure silk and Silk Mark, colours on screen, exchanges, delivery, Cash on Delivery and visiting our Mylapore store.",
};

type QA = { q: string; a: string; link?: { href: string; label: string } };

const QUESTIONS: QA[] = [
  {
    q: "Is it pure silk?",
    a: "Our pure silk sarees carry the Silk Mark label. You can see the fabric and zari type on each saree page.",
  },
  {
    q: "Will the colour look the same at home?",
    a: "Phone screens can change a colour a little. Book a video call and we will show you the saree in daylight.",
    link: { href: "/video-call", label: "Book a video call" },
  },
  {
    q: "Can I see a saree before I buy it?",
    a: "Yes. Visit our store in Mylapore, Chennai, or book a free video call and we will show you the sarees live, side by side.",
    link: { href: "/our-store", label: "Find our store" },
  },
  {
    q: "What if I want to exchange it?",
    a: "Ask us within 7 days of delivery. Keep the saree unused, with its tags and Silk Mark label. Stitched or customised sarees cannot be exchanged.",
    link: { href: "/policies/returns", label: "Read the exchange rules" },
  },
  {
    q: "How will it reach me?",
    a: "Every parcel is insured. Delivery is free above ₹5,000, and ₹150 below that. You will get tracking details on WhatsApp once it ships.",
    link: { href: "/policies/shipping", label: "Read about delivery" },
  },
  {
    q: "Can I pay when the saree arrives?",
    a: "Yes, Cash on Delivery is available. We call you to confirm every Cash on Delivery order before we send it.",
  },
  {
    q: "What if my saree arrives damaged?",
    a: "Please share an unboxing video within 48 hours of delivery and we will arrange a free pickup and a replacement or a full refund.",
    link: { href: "/policies/returns", label: "Read the returns policy" },
  },
  {
    q: "Do you sell more than sarees?",
    a: "Yes. Besides silk sarees we have kurtis, women's wear, men's wear and Swamy gifting collections. We are adding them to the website; until then, visit the store or message us on WhatsApp.",
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: QUESTIONS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="mx-auto mt-8 max-w-3xl px-4 sm:mt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">Help</p>
      <h1 className="h-display mt-3 text-4xl leading-tight sm:text-5xl">Frequently asked questions</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">What customers ask us most before they buy.</p>

      <div className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white sm:mt-10">
        {QUESTIONS.map(({ q, a, link }, i) => (
          <details key={q} className="group" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 text-lg font-medium text-ink sm:px-7 [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="-mt-1 px-5 pb-5 text-[16px] leading-relaxed text-muted sm:px-7">
              <p>{a}</p>
              {link && (
                <Link href={link.href} className="mt-2 inline-block py-1 font-medium text-plum underline underline-offset-4">
                  {link.label}
                </Link>
              )}
            </div>
          </details>
        ))}
      </div>

      <Suspense fallback={<div className="mt-8 h-32" />}>
        <StillQuestions />
      </Suspense>
    </div>
  );
}

async function StillQuestions() {
  const store = await getStoreInfo();
  return (
    <div className="mt-8 rounded-2xl bg-soft p-6 text-center sm:p-8">
      <p className="font-serif text-2xl">Have another question?</p>
      <p className="mt-2 text-muted">We usually reply within the hour.</p>
      <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
        <a href={whatsappHref(store.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn bg-whatsapp text-white hover:brightness-95">
          WhatsApp us
        </a>
        <a href={telHref(store.phone)} className="btn-outline">
          Call {prettyPhone(store.phone)}
        </a>
      </div>
    </div>
  );
}
