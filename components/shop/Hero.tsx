import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getActiveBanner } from "@/lib/catalog";
import { variantUrl } from "@/lib/image-variants";

const DEFAULT = {
  kind: "PHOTO" as const,
  title: "Silk that feels like home.",
  subtitle: "Handwoven Kanchipuram silks, made slowly by weaver families we have known for fifty years.",
  buttonText: "Shop the edit",
  link: "/shop",
  image: "/brand/fabric-purple.jpg",
  phoneImage: "/brand/bride-trees.jpg",
};

const HEIGHT = "h-[min(78svh,600px)] min-h-[440px] lg:h-[640px]";

export function HeroSkeleton() {
  return <div className={`${HEIGHT} bg-plum`} />;
}

/** The single homepage banner. Set in the admin (Banners); falls back to the standard one. */
export async function Hero() {
  const b = (await getActiveBanner()) ?? DEFAULT;
  const ad = b.kind === "AD";

  const picture = (
    <picture>
      <source media="(max-width: 767px)" srcSet={variantUrl(b.phoneImage ?? b.image, 1200)} />
      <img
        src={b.image}
        alt={ad ? b.title : ""}
        fetchPriority="high"
        className={ad ? "block h-auto w-full" : "absolute inset-0 size-full object-cover object-[50%_25%]"}
      />
    </picture>
  );

  if (ad) {
    return (
      <section>
        <h1 className="sr-only">{b.title}</h1>
        <Link href={b.link} className="block">
          {picture}
        </Link>
      </section>
    );
  }

  return (
    <section className={`relative overflow-hidden bg-plum ${HEIGHT}`}>
      {picture}
      {/* Darkens the photo behind the text so it stays readable */}
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-[#1f0a1e]/90 via-[#1f0a1e]/40 to-transparent md:bg-linear-to-r md:from-[#1f0a1e]/90 md:via-[#1f0a1e]/45 md:via-45% md:to-75%" />
      <div className="relative mx-auto flex h-full max-w-[1360px] flex-col justify-end px-5 pb-10 text-white sm:px-8 md:justify-center md:pb-0 lg:px-10">
        <h1 className="h-display max-w-[620px] text-white! text-3xl leading-tight text-balance sm:text-5xl lg:text-7xl">{b.title}</h1>
        {b.subtitle && <p className="mt-4 max-w-[460px] text-[17px] leading-relaxed text-white/90 sm:mt-6 sm:text-lg">{b.subtitle}</p>}
        {b.buttonText && (
          <Link href={b.link} className="btn mt-6 self-start bg-gold-light text-plum hover:bg-white sm:mt-8">
            {b.buttonText} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
    </section>
  );
}
