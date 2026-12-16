import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ContentPage } from "@/components/shop/ContentPage";
import { getStoreInfo, mapsHref, prettyPhone, telHref, whatsappHref } from "@/lib/store";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  return (
    <ContentPage title={<>Contact us</>} intro="We're happy to help you choose, track an order, or answer any question.">
      <Suspense fallback={<div className="h-40" />}>
        <Details />
      </Suspense>
      <h2>See sarees live</h2>
      <p>
        <Link href="/video-call" className="underline underline-offset-4">
          Book a video call
        </Link>{" "}
        and we&apos;ll show you sarees in natural light.
      </p>
      <h2>Questions</h2>
      <p>
        Many answers are on our{" "}
        <Link href="/faq" className="underline underline-offset-4">
          FAQ page
        </Link>
        .
      </p>
    </ContentPage>
  );
}

async function Details() {
  const store = await getStoreInfo();
  return (
    <>
      <h2>Visit our store</h2>
      <p>
        {store.address}
        <br />
        <a href={mapsHref(store.address)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          Get directions
        </a>
      </p>
      <h2>Call or WhatsApp</h2>
      <p>
        <a href={telHref(store.phone)} className="underline underline-offset-4">
          {prettyPhone(store.phone)}
        </a>
        {" · "}
        <a href={whatsappHref(store.whatsapp)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          Chat on WhatsApp
        </a>
      </p>
    </>
  );
}
