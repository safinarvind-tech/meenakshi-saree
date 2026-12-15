import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our story",
  description:
    "Three generations of one family at Sri Meenakshi Silk House, Mylapore, Chennai, since 1972. Meet our founder Kanagaraj, Velumani and Mrs. Nandhini.",
};

type Profile = {
  generation: string;
  name: string;
  headline: string;
  role: string;
  photo?: { src: string; alt: string };
  paragraphs: string[];
  quote: string;
};

const PROFILES: Profile[] = [
  {
    generation: "1st generation · 1972–2003",
    name: "Kanagaraj",
    headline: "Remembering Our Founder, Kanagaraj (1972)",
    role: "1st Generation Founder, Sri Meenakshi Silk House",
    photo: { src: "/brand/family/kanagaraj.jpg", alt: "Our late founder Kanagaraj in a white shirt, greeting with folded hands" },
    paragraphs: [
      "In 1972, our late grandfather and founder, Kanagaraj, opened the doors of Sri Meenakshi Silk House in a small 300-square-foot shop in Mylapore, Chennai. He started with a straightforward belief that still guides us today: treat every customer with genuine respect, keep prices fair, and never compromise on the quality of silk.",
      "For more than thirty years, from 1972 until 2003, Kanagaraj stood behind that counter every day. There were no big advertisements or flashy promotions to bring people in, only honest weaves, reasonable margins, and personal care. He knew regular families by name, understood their wedding and festival traditions, and made sure every saree carried our family’s word.",
      "Even after his passing, Kanagaraj’s values remain the foundation of Sri Meenakshi Silk House. Every time a family walks into our Mylapore showroom and finds a saree they love, his spirit and hard work live on in the trust our customers place in us.",
    ],
    quote: "A business grows not on big advertisements, but on the honest word and lasting trust shared with every family.",
  },
  {
    generation: "2nd generation · since 2003",
    name: "Velumani",
    headline: "Carrying Forward My Late Father’s Legacy in Mylapore",
    role: "Managing Partner & 2nd Generation Leader, Sri Meenakshi Silk House",
    photo: { src: "/brand/family/velumani.jpg", alt: "Velumani in a white shirt, smiling and greeting with folded hands" },
    paragraphs: [
      "Vanakkam! I am Velumani, and since 2003, I have had the privilege of running Sri Meenakshi Silk House after more than three decades of dedication by my late father, Kanagaraj. Stepping into his shoes came with a clear responsibility: protect the honesty and fairness he built while growing the store for families who kept returning year after year.",
      "With the enduring blessings and memory of my late father, alongside the support of loyal customers in Mylapore, we expanded step by step from a small space into four adjoining spaces totaling 1,500 square feet. That growth happened through word of mouth rather than paid ads because shoppers felt comfortable, respected, and confident in the value they received.",
      "Today, I personally oversee our collection across budgets, from simple everyday sarees starting around ₹150 to rich silk sarees up to ₹10,000, including pieces chosen for temple offerings and family celebrations. Whether you visit for a single festive saree or a full wedding occasion, I stand behind the quality and welcome you into a spacious showroom where your whole family can choose at ease.",
    ],
    quote: "Every step of our growth in Mylapore has been guided by my late father’s values and the faith of the families who walk through our doors.",
  },
  {
    generation: "3rd generation · today",
    name: "Mrs. Nandhini",
    headline: "Honoring My Late Grandfather’s Roots as We Grow Online",
    role: "3rd Generation Leader & Digital Growth Lead, Sri Meenakshi Silk House",
    // Photo to be supplied by the shop: add it here as { src: "/brand/family/nandhini.jpg", alt: "…" }
    paragraphs: [
      "Hello! I am Mrs. Nandhini, representing the third generation at Sri Meenakshi Silk House. Growing up with the memory and blessings of my late grandfather, Kanagaraj, and watching my father Velumani work tirelessly for our customers in Mylapore shaped how I see this business. To our family, a silk saree is more than fabric; it is part of a family’s memory and celebration.",
      "After completing my MBA and spending four years in a corporate career, I chose to return and work alongside my father in our family business. Being part of the shop floor lets me learn directly from decades of hands-on experience while helping families pick weaves that suit both timeless tradition and today’s occasions.",
      "I am also passionate about growing our online presence so more people can discover Sri Meenakshi Silk House beyond our neighborhood. My goal is to share clear, honest views of our collections online and reach a wider audience while keeping the warm, personal care our family has offered since 1972.",
    ],
    quote: "Carrying forward my late grandfather’s legacy means sharing our family’s honesty and silk collections with many more homes while keeping our personal touch intact.",
  },
];

const MILESTONES = [
  { year: "1972", text: "Kanagaraj opens a 300 sq ft shop in Mylapore, Chennai." },
  { year: "2003", text: "Velumani takes over and grows the store by word of mouth." },
  { year: "Today", text: "Four adjoining spaces, 1,500 sq ft, and now online too." },
];

// Small uppercase label above headings (design: Jost 500 · 12px · tracking 0.2em · Silk Red)
const eyebrow = "text-xs font-medium tracking-[0.2em] text-silk uppercase";

export default function OurStoryPage() {
  return (
    // The negative bottom margin lets the ivory run into the footer (the footer has a top margin).
    <div className="-mb-16 bg-ivory text-earth sm:-mb-24">
      <section className="wrap py-14 sm:py-22">
        <p className={eyebrow}>Since 1972 · Mylapore, Chennai</p>
        <h1 className="mt-4 max-w-3xl font-serif text-[36px] leading-[1.05] font-medium text-balance text-earth sm:text-[58px]">
          Three generations, one family’s word
        </h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-[1.65] text-earth-muted sm:text-base">
          From a 300-square-foot shop to a spacious showroom in Mylapore, Sri Meenakshi Silk House has grown the same way for over fifty years:
          honest weaves, fair prices and personal care for every family who walks in.
        </p>

        <ol className="mt-10 grid gap-px overflow-hidden rounded-[14px] border border-earth-line bg-earth-line sm:mt-14 sm:grid-cols-3">
          {MILESTONES.map((m) => (
            <li key={m.year} className="bg-white p-5 sm:p-7">
              <p className="font-serif text-[30px] leading-none font-medium text-silk sm:text-[42px]">{m.year}</p>
              <p className="mt-2 text-[15px] leading-[1.6] text-earth-muted">{m.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {PROFILES.map((p, i) => (
        <ProfileSection key={p.name} profile={p} flip={i % 2 === 1} tinted={i % 2 === 0} />
      ))}

      <section className="wrap py-14 text-center sm:py-22">
        <p className={eyebrow}>Visit us</p>
        <h2 className="mx-auto mt-3 max-w-2xl font-serif text-[30px] leading-[1.1] font-medium text-balance sm:text-[42px]">
          Come and choose at ease, in Mylapore or from home
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.65] text-earth-muted">
          Walk into our showroom with your family, or book a video call and we will open the cupboards for you.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/shop"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-silk px-7 text-[13px] font-medium tracking-[0.12em] text-white uppercase transition-colors hover:bg-silk-dark"
          >
            Shop sarees
          </Link>
          <Link
            href="/video-call"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-earth bg-white px-7 text-[13px] font-medium tracking-[0.12em] text-earth uppercase transition-colors hover:bg-sandal"
          >
            Book a video call
          </Link>
        </div>
      </section>
    </div>
  );
}

function ProfileSection({ profile: p, flip, tinted }: { profile: Profile; flip: boolean; tinted: boolean }) {
  return (
    <section className={tinted ? "bg-sandal" : "bg-ivory"} aria-labelledby={`profile-${p.name}`}>
      <div className="wrap grid items-start gap-8 py-14 sm:py-22 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className={`mx-auto w-full max-w-md lg:sticky lg:top-28 lg:max-w-none ${flip ? "lg:order-2" : ""}`}>
          {p.photo ? (
            <div className="relative aspect-3/4 overflow-hidden rounded-[14px] border border-earth-line bg-earth-line">
              <Image src={p.photo.src} alt={p.photo.alt} fill sizes="(min-width: 1024px) 40vw, (min-width: 640px) 448px, 100vw" className="object-cover object-top" />
            </div>
          ) : (
            <div
              className="grid aspect-3/4 place-items-center rounded-[14px] border border-zari/50 bg-silk text-center"
              role="img"
              aria-label={`${p.name}, photo coming soon`}
            >
              <div>
                <p className="font-serif text-[96px] leading-none font-medium text-zari-light">{p.name.replace("Mrs. ", "").charAt(0)}</p>
                <p className="mt-4 text-xs tracking-[0.2em] text-zari-light/80 uppercase">{p.name}</p>
              </div>
            </div>
          )}
          <p className="mt-4 text-xs font-medium tracking-[0.2em] text-earth-muted uppercase">{p.generation}</p>
        </div>

        <div className={flip ? "lg:order-1" : ""}>
          <p className="text-xs font-medium tracking-[0.2em] text-silk uppercase">{p.role}</p>
          <h2 id={`profile-${p.name}`} className="mt-3 font-serif text-[30px] leading-[1.1] font-medium text-balance text-earth sm:text-[42px]">
            {p.headline}
          </h2>
          <div className="mt-6 space-y-5 text-[15px] leading-[1.65] text-earth-muted sm:text-base sm:leading-[1.75]">
            {p.paragraphs.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
          <figure className="mt-8 border-l-2 border-zari pl-5 sm:pl-6">
            <blockquote className="font-serif text-[22px] leading-[1.35] font-medium text-earth italic">“{p.quote}”</blockquote>
            <figcaption className="mt-3 text-xs font-medium tracking-[0.2em] text-silk uppercase">{p.name}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
