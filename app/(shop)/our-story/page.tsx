import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getStoryContent, type StoryProfile } from "@/lib/pages";
import { NAME_FONTS } from "@/lib/name-fonts";

export const metadata: Metadata = {
  title: "Our story",
  description:
    "Three generations of one family at Sri Meenakshi Silk House, Mylapore, Chennai, since 1972. Meet our founder Kanagaraj, Velumani Kanagaraj and Nandhini Velumani.",
};

// Small uppercase label above headings (design: Jost 500 · 12px · tracking 0.2em · Silk Red)
const eyebrow = "text-xs font-medium tracking-[0.2em] text-silk uppercase";

// The family's names use their own font (chosen in Admin → Pages → Our story), so they stand out.
type NameFont = (typeof NAME_FONTS)[keyof typeof NAME_FONTS];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Bolds the family's names wherever they appear in a piece of text. */
function withNames(text: string, names: string[]) {
  const words = [...new Set(names.flatMap((n) => n.replace(/^(mrs|mr|ms|dr|smt|shri)\.?\s+/i, "").split(/\s+/)).filter((w) => w.length > 2))];
  if (!words.length) return text;
  const alt = words.sort((a, b) => b.length - a.length).map(esc).join("|");
  const re = new RegExp(`((?:Mrs\\.\\s+)?(?:${alt})(?:\\s+(?:${alt}))*)`, "g");
  return text.split(re).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-silk">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

/** Text, photos and profiles come from Admin → Pages → Our story. */
export default function OurStoryPage() {
  return (
    <Suspense fallback={<div className="-mb-16 min-h-screen bg-ivory sm:-mb-24" />}>
      <Story />
    </Suspense>
  );
}

async function Story() {
  const c = await getStoryContent();
  const names = c.profiles.map((p) => p.name);
  return (
    // The negative bottom margin lets the ivory run into the footer (the footer has a top margin).
    <div className="-mb-16 bg-ivory text-earth sm:-mb-24">
      <section className="wrap py-14 sm:py-22">
        {c.eyebrow && <p className={eyebrow}>{c.eyebrow}</p>}
        <h1 className="mt-4 max-w-3xl font-serif text-[36px] leading-[1.05] font-medium text-balance text-earth sm:text-[58px]">
          {c.heading}
        </h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-[1.65] text-earth-muted sm:text-base">
          {c.intro}
        </p>

        {c.milestones.length > 0 && (
        <ol
          className={`mt-10 grid gap-px overflow-hidden rounded-[14px] border border-earth-line bg-earth-line sm:mt-14 ${
            c.milestones.length % 3 === 0 ? "sm:grid-cols-3" : c.milestones.length % 2 === 0 ? "sm:grid-cols-2" : "sm:grid-cols-3"
          }`}
        >
          {c.milestones.map((m) => (
            <li key={m.year} className="bg-white p-5 sm:p-7">
              <p className="font-serif text-[30px] leading-none font-medium text-silk sm:text-[42px]">{m.year}</p>
              <p className="mt-2 text-[15px] leading-[1.6] text-earth-muted">{withNames(m.text, names)}</p>
            </li>
          ))}
        </ol>
        )}
      </section>

      {c.profiles.map((p, i) => (
        <ProfileSection key={p.key} profile={p} names={names} font={NAME_FONTS[c.nameFont] ?? NAME_FONTS.cinzel} flip={i % 2 === 1} tinted={i % 2 === 0} />
      ))}

      <section className="wrap py-14 text-center sm:py-22">
        {c.ctaEyebrow && <p className={eyebrow}>{c.ctaEyebrow}</p>}
        <h2 className="mx-auto mt-3 max-w-2xl font-serif text-[30px] leading-[1.1] font-medium text-balance sm:text-[42px]">
          {c.ctaHeading}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.65] text-earth-muted">
          {c.ctaText}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/our-store"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-silk px-7 text-[13px] font-medium tracking-[0.12em] text-white uppercase transition-colors hover:bg-silk-dark"
          >
            Visit store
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

function ProfileSection({ profile: p, names, font, flip, tinted }: { profile: StoryProfile; names: string[]; font: NameFont; flip: boolean; tinted: boolean }) {
  return (
    <section className={tinted ? "bg-sandal" : "bg-ivory"} aria-labelledby={`profile-${p.key}`}>
      <div className="wrap grid items-start gap-8 py-14 sm:py-22 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className={`mx-auto w-full max-w-md lg:sticky lg:top-28 lg:max-w-none ${flip ? "lg:order-2" : ""}`}>
          {p.photo ? (
            <div className="relative aspect-3/4 overflow-hidden rounded-[14px] border border-earth-line bg-earth-line">
              <Image src={p.photo} alt={p.photoAlt || p.name} fill sizes="(min-width: 1024px) 40vw, (min-width: 640px) 448px, 100vw" className="object-cover object-top" />
            </div>
          ) : (
            <div
              className="grid aspect-3/4 place-items-center rounded-[14px] border border-zari/50 bg-silk text-center"
              role="img"
              aria-label={`${p.name}, photo coming soon`}
            >
              <div>
                <p className="font-serif text-[96px] leading-none font-medium text-zari-light">{p.name.replace("Mrs. ", "").charAt(0)}</p>
                <p className={`${font.className} ${font.small} mt-4 px-4 leading-tight text-balance text-zari-light`}>{p.name}</p>
              </div>
            </div>
          )}
          <p className="mt-4 text-xs font-medium tracking-[0.2em] text-earth-muted uppercase">{p.generation}</p>
        </div>

        <div className={flip ? "lg:order-1" : ""}>
          <p className={`${font.className} ${font.big} text-balance text-silk`}>{p.name}</p>
          <div className="mt-3 flex items-center gap-3" aria-hidden>
            <span className="h-px w-10 bg-zari" />
            <span className="size-1.5 rotate-45 bg-zari" />
            <span className="h-px w-10 bg-zari" />
          </div>
          <p className="mt-4 text-xs font-medium tracking-[0.2em] text-earth-muted uppercase">{p.role}</p>
          <h2 id={`profile-${p.key}`} className="mt-3 font-serif text-[30px] leading-[1.1] font-medium text-balance text-earth sm:text-[42px]">
            {p.headline}
          </h2>
          <div className="mt-6 space-y-5 text-[15px] leading-[1.65] text-earth-muted sm:text-base sm:leading-[1.75]">
            {p.paragraphs.map((text, i) => (
              <p key={i}>{withNames(text, names)}</p>
            ))}
          </div>
          {p.quote && (
            <figure className="mt-8 border-l-2 border-zari pl-5 sm:pl-6">
              <blockquote className="font-serif text-[22px] leading-[1.35] font-medium text-earth italic">“{p.quote}”</blockquote>
              <figcaption className={`${font.className} ${font.small} mt-3 leading-tight text-silk`}>— {p.name}</figcaption>
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}
