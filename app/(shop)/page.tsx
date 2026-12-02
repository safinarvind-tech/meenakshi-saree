import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, Sparkles, Truck, Video } from "lucide-react";
import { getNewArrivals } from "@/lib/catalog";
import { Hero, HeroSkeleton } from "@/components/shop/Hero";
import { ProductCard, ProductGridSkeleton } from "@/components/shop/ProductCard";

const CATEGORIES = [
  { href: "/shop?category=kanchipuram", label: "Kanchipuram", img: "/brand/studio-orange.jpg" },
  { href: "/shop?category=bridal", label: "Bridal", img: "/brand/bride-mustard.jpg" },
  { href: "/shop?category=banarasi", label: "Banarasi", img: "/brand/teal.jpg" },
  { href: "/shop?category=soft-silk", label: "Soft silk", img: "/brand/green-silver.jpg" },
];

const STEPS = [
  { img: "/brand/fabric-orange.jpg", title: "Woven by hand", text: "Every saree takes 80 to 200 hours on a traditional pit loom." },
  { img: "/brand/stack.jpg", title: "Checked by family", text: "Silk Mark certified, zari purity tested before it reaches you." },
  { img: "/brand/bangles.jpg", title: "Delivered with care", text: "Gift-ready packaging and free insured shipping across India." },
];

const TRUST = [
  { icon: BadgeCheck, title: "Silk Mark certified", text: "Every pure silk saree carries its Silk Mark label." },
  { icon: Sparkles, title: "Direct from weavers", text: "No middlemen. Fair prices for weavers and for you." },
  { icon: Video, title: "See it live first", text: "Book a video call and see the saree before you buy." },
  { icon: Truck, title: "Free shipping", text: "Free insured delivery across India on orders above ₹5,000." },
];

async function NewArrivals() {
  const products = await getNewArrivals(4);
  if (products.length === 0) {
    return <p className="rounded-2xl bg-white p-10 text-center text-muted">New sarees are on the loom. Check back soon.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>
      <div className="saree-border" aria-hidden />

      <section className="wrap mt-12 sm:mt-16">
        <h2 className="h-display text-3xl sm:text-4xl">Shop by category</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c.href} href={c.href} className="group block border border-line bg-white">
              <span className="relative block aspect-[4/5] overflow-hidden bg-soft">
                <Image
                  src={c.img}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </span>
              <span className="flex items-center justify-between gap-2 px-3 py-3 font-serif text-lg text-navy sm:px-4 sm:text-xl">
                {c.label} <ArrowRight className="size-5 shrink-0 text-gold" strokeWidth={1.6} />
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/shop" className="btn-outline">All sarees</Link>
          <Link href="/shop?max=15000" className="btn-outline">Under ₹15,000</Link>
        </div>
      </section>

      <section className="wrap mt-14 sm:mt-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="h-display text-3xl sm:text-4xl">New arrivals</h2>
          <Link href="/shop" className="btn-outline hidden sm:inline-flex">
            View all sarees
          </Link>
        </div>
        <Suspense fallback={<ProductGridSkeleton />}>
          <NewArrivals />
        </Suspense>
        <Link href="/shop" className="btn-outline mt-5 w-full sm:hidden">
          View all sarees
        </Link>
      </section>

      <section className="mt-14 bg-navy text-white sm:mt-20">
        <div className="wrap flex flex-col gap-6 py-10 sm:py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="h-display text-3xl text-white! sm:text-4xl">See the saree on a video call</h2>
            <p className="mt-2 max-w-xl text-lg text-white/85">Pick a time. We will show you the colours and border live, for free.</p>
          </div>
          <Link href="/video-call" className="btn-gold shrink-0 self-start md:self-auto">
            <Video className="size-5" strokeWidth={1.6} /> Book a video call
          </Link>
        </div>
      </section>

      <section className="wrap mt-14 sm:mt-20">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="h-display text-3xl sm:text-4xl">How your saree is made</h2>
          <Link href="/our-story" className="btn-outline self-start">Read our story</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <article key={s.title} className="border border-line bg-white">
              <div className="relative h-48 sm:h-56">
                <Image src={s.img} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <div className="p-5">
                <h3 className="font-serif text-2xl text-navy">{s.title}</h3>
                <p className="mt-1.5 text-muted">{s.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap mt-14 sm:mt-20">
        <h2 className="h-display text-3xl sm:text-4xl">Why families trust us</h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 border-t border-line pt-8 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="size-8 text-gold" strokeWidth={1.4} />
              <h3 className="mt-3 font-serif text-lg text-navy sm:text-xl">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
