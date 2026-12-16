import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MapPin, Phone, Video } from "lucide-react";
import { getStoreInfo, mapsHref, prettyPhone, telHref, whatsappHref } from "@/lib/store";
import { WhatsAppIcon } from "@/components/shop/SocialIcons";

export const metadata: Metadata = {
  title: "Our store in Mylapore, Chennai",
  description: "Visit Sri Meenakshi Silk House on Ramakrishna Mutt Road, Mylapore, Chennai. Silk sarees, kurtis, women's and men's wear since 1972.",
};

const COUNTERS = ["Silk sarees", "Kurtis", "Women's wear", "Men's wear", "Swamy gifting collections"];

export default function OurStorePage() {
  return (
    <div className="-mb-16 bg-mist sm:-mb-24">
      <section className="wrap grid items-center gap-8 pt-8 pb-14 sm:pt-14 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:pb-[88px]">
        <div>
          <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">Since 1972 · Mylapore, Chennai</p>
          <h1 className="h-display mt-3 text-4xl leading-[1.08] text-balance sm:text-[56px]">Come and see us</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
            Our family has welcomed customers to the store for three generations. Take your time, hold the silk in daylight, and let us open
            the cupboards for you.
          </p>
          <Suspense fallback={<div className="mt-8 h-48" />}>
            <Details />
          </Suspense>
        </div>
        <div className="relative aspect-[4/3.2] overflow-hidden rounded-[20px] bg-soft">
          <Image src="/brand/stack.jpg" alt="Folded silk sarees with gold zari borders at our store" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>

      <section className="bg-soft py-14 sm:py-[88px]">
        <div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="h-display text-[30px] leading-tight sm:text-[42px]">What you will find</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {COUNTERS.map((c) => (
                <li key={c} className="py-3.5 font-serif text-xl">
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-6 sm:p-8">
            <Video className="size-7 text-plum" strokeWidth={1.5} />
            <h2 className="mt-4 font-serif text-3xl">Can&apos;t come to Mylapore?</h2>
            <p className="mt-3 leading-relaxed text-muted">
              Book a video call and we will show you sarees live, in daylight, side by side, just as we would in the store.
            </p>
            <Link href="/video-call" className="btn-primary mt-6">
              Book a video call
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

async function Details() {
  const store = await getStoreInfo();
  return (
    <>
      <address className="mt-8 space-y-4 text-[16px] leading-relaxed not-italic">
        <p className="flex gap-3">
          <MapPin className="mt-1 size-5 shrink-0 text-plum" strokeWidth={1.6} />
          <span>{store.address}</span>
        </p>
        <p className="flex items-center gap-3">
          <Phone className="size-5 shrink-0 text-plum" strokeWidth={1.6} />
          <a href={telHref(store.phone)} className="underline-offset-4 hover:underline">
            {prettyPhone(store.phone)}
          </a>
        </p>
      </address>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <a href={mapsHref(store.address)} target="_blank" rel="noopener noreferrer" className="btn-primary">
          <MapPin className="size-[18px]" strokeWidth={1.6} /> Get directions
        </a>
        <a href={whatsappHref(store.whatsapp, "Hi, I'd like to visit the store.")} target="_blank" rel="noopener noreferrer" className="btn bg-whatsapp text-white hover:brightness-95">
          <WhatsAppIcon className="size-[18px]" /> WhatsApp us
        </a>
      </div>
    </>
  );
}
