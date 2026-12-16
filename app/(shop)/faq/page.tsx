import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronDown } from "lucide-react";
import { getStoreInfo, prettyPhone, telHref, whatsappHref } from "@/lib/store";
import { getFaqs } from "@/lib/pages";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Pure silk and Silk Mark, colours on screen, exchanges, delivery, Cash on Delivery and visiting our Mylapore store.",
};

/** Questions come from Admin → FAQs, in the order set there. */
export default function FaqPage() {
  return (
    <div className="mx-auto mt-8 max-w-3xl px-4 sm:mt-14">
      <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">Help</p>
      <h1 className="h-display mt-3 text-4xl leading-tight sm:text-5xl">Frequently asked questions</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">What customers ask us most before they buy.</p>
      <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-2xl bg-white" />}>
        <Questions />
      </Suspense>
      <Suspense fallback={<div className="mt-8 h-32" />}>
        <StillQuestions />
      </Suspense>
    </div>
  );
}

async function Questions() {
  const faqs = await getFaqs();
  if (faqs.length === 0) return <div className="mt-8" />;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white sm:mt-10">
        {faqs.map((f, i) => (
          <details key={f.id} className="group" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 text-lg font-medium text-ink sm:px-7 [&::-webkit-details-marker]:hidden">
              {f.question}
              <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="-mt-1 space-y-3 px-5 pb-5 text-[16px] leading-relaxed text-muted sm:px-7">
              {f.answer.split(/\n\s*\n/).map((para, j) => (
                <p key={j} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
              {f.linkLabel && f.linkHref && (
                <Link href={f.linkHref} className="inline-block py-1 font-medium text-plum underline underline-offset-4">
                  {f.linkLabel}
                </Link>
              )}
            </div>
          </details>
        ))}
      </div>
    </>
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
