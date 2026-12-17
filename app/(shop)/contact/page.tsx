import type { Metadata } from "next";
import { Suspense } from "react";
import { MapPin, Phone } from "lucide-react";
import { SupportPage, SupportSkeleton } from "@/components/shop/SupportPage";
import { WhatsAppIcon } from "@/components/shop/SocialIcons";
import { getStoreInfo, mapsHref, prettyPhone, telHref, whatsappHref } from "@/lib/store";

export const metadata: Metadata = { title: "Contact us" };

/** Address and numbers come from Admin → Store details; the rest of the text from Admin → Customer support. */
export default function ContactPage() {
  return (
    <Suspense fallback={<SupportSkeleton />}>
      <Contact />
    </Suspense>
  );
}

async function Contact() {
  const store = await getStoreInfo();
  const top = (
    <div className="mb-8 grid gap-4 border-b border-line pb-8 sm:grid-cols-2">
      <div className="flex gap-3">
        <MapPin className="mt-1 size-5 shrink-0 text-plum" strokeWidth={1.6} />
        <div>
          <h2 className="font-serif text-xl">Visit our store</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink/90">{store.address}</p>
          <a href={mapsHref(store.address)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-plum underline underline-offset-4">
            Get directions
          </a>
        </div>
      </div>
      <div className="flex gap-3">
        <Phone className="mt-1 size-5 shrink-0 text-plum" strokeWidth={1.6} />
        <div>
          <h2 className="font-serif text-xl">Call or WhatsApp</h2>
          <a href={telHref(store.phone)} className="mt-1 block text-[15px] text-ink underline underline-offset-4">
            {prettyPhone(store.phone)}
          </a>
          <a
            href={whatsappHref(store.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 text-sm text-plum underline underline-offset-4"
          >
            <WhatsAppIcon className="size-4" /> Chat on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
  return <SupportPage page="contact" top={top} />;
}
