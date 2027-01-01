"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export type Slide = {
  /** photo: text over a full-width photo · split: text panel + portrait photo · ad: a ready-made image */
  layout: "photo" | "split" | "ad";
  eyebrow?: string;
  title: string;
  subtitle?: string;
  buttonText?: string;
  link: string;
  image: string;
  phoneImage?: string;
  phoneSrc?: string;
};

export const HERO_HEIGHT = "h-[min(80svh,620px)] min-h-[460px] lg:h-[620px]";
/** Only wide posters (ads) with no phone photo: on phones the banner takes the poster's own shape, so nothing is cut off. */
const POSTER_HEIGHT = "aspect-[12/5] md:aspect-auto md:h-[min(80svh,620px)] md:min-h-[460px] lg:h-[620px]";
/** A poster with its words in the picture and no phone photo: phones must show all of it, not a cropped middle. */
const wholeOnPhone = (s: Slide) => s.layout === "ad" && !s.phoneImage;
const DELAY = 6000; // next slide every 6 s (design handoff, page 05)

function SlideBody({ s, first }: { s: Slide; first: boolean }) {
  const Title = first ? "h1" : "h2";
  const picture = (className: string) => (
    <picture>
      {s.phoneSrc && <source media="(max-width: 767px)" srcSet={s.phoneSrc} />}
      <img
        src={s.image}
        alt={s.layout === "ad" ? s.title : ""}
        fetchPriority={first ? "high" : "low"}
        loading={first ? "eager" : "lazy"}
        className={className}
      />
    </picture>
  );
  const text = (
    <>
      {s.eyebrow && <p className="mb-3 text-xs font-medium tracking-[0.2em] text-gold-light uppercase">{s.eyebrow}</p>}
      <Title className="h-display max-w-[620px] text-[36px] leading-[1.05] text-balance text-white! sm:text-5xl lg:text-[62px]">{s.title}</Title>
      {s.subtitle && <p className="mt-4 max-w-[480px] text-[16px] leading-relaxed text-white/90 sm:mt-5 sm:text-lg">{s.subtitle}</p>}
      {s.buttonText && (
        <Link href={s.link} className="btn mt-6 self-start bg-gold text-[13px] tracking-[0.12em] text-royal uppercase hover:bg-gold-light sm:mt-8">
          {s.buttonText} <ArrowRight className="size-4" />
        </Link>
      )}
    </>
  );

  if (s.layout === "ad") {
    const whole = wholeOnPhone(s);
    return (
      <Link href={s.link} className="relative block size-full">
        <Title className="sr-only">{s.title}</Title>
        {/* Phones: the whole poster, with a soft blurred copy filling any space around it */}
        {whole && <img src={s.phoneSrc ?? s.image} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover blur-2xl md:hidden" />}
        {picture(`relative size-full ${whole ? "object-contain md:object-cover" : "object-cover"}`)}
      </Link>
    );
  }

  if (s.layout === "split") {
    return (
      <div className="relative size-full md:grid md:grid-cols-[1.15fr_1fr]">
        <div className="absolute inset-0 md:relative md:order-2">{picture("size-full object-cover object-[50%_18%]")}</div>
        <div aria-hidden className="absolute inset-0 bg-linear-to-t from-[#2a1e1a]/90 via-[#2a1e1a]/35 to-transparent md:hidden" />
        <div className="relative flex h-full flex-col justify-end bg-transparent px-5 pb-16 sm:px-8 md:justify-center md:bg-plum md:px-12 md:pb-0 lg:px-20">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="relative size-full">
      {picture("absolute inset-0 size-full object-cover object-[50%_25%]")}
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-[#2a1e1a]/90 via-[#2a1e1a]/40 to-transparent md:bg-linear-to-r md:from-[#2a1e1a]/90 md:via-[#2a1e1a]/45 md:via-45% md:to-75%"
      />
      <div className="relative mx-auto flex h-full max-w-[1360px] flex-col justify-end px-5 pb-16 sm:px-8 md:justify-center md:pb-0 lg:px-10">{text}</div>
    </div>
  );
}

/** Cross-fading banner slideshow: auto-play, arrows, dots, swipe and ← → keys. Pauses on hover, focus and hidden tabs. */
export function HeroSlider({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const many = slides.length > 1;
  const postersOnly = slides.every(wholeOnPhone);
  const go = useCallback((i: number) => setIndex((i + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % slides.length);
    }, DELAY);
    return () => clearInterval(t);
  }, [many, paused, slides.length, index]);

  return (
    <section
      className={`relative overflow-hidden bg-plum ${postersOnly ? POSTER_HEIGHT : HERO_HEIGHT}`}
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      {slides.map((s, i) => (
        <div
          key={i}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${slides.length}`}
          aria-hidden={i !== index}
          inert={i !== index}
          className={`absolute inset-0 transition-opacity duration-[600ms] ease-out motion-reduce:transition-none ${i === index ? "z-[1] opacity-100" : "opacity-0"}`}
        >
          <SlideBody s={s} first={i === 0} />
        </div>
      ))}

      {many && (
        <div
          className={`absolute inset-x-0 bottom-0 z-[2] mx-auto flex max-w-[1360px] items-center justify-between px-5 sm:px-8 lg:px-10 ${postersOnly ? "pb-1 md:pb-5" : "pb-5"}`}
        >
          <div className="flex items-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === index}
                className="grid h-8 cursor-pointer place-items-center"
              >
                <span className={`block h-1.5 rounded-full transition-all ${i === index ? "w-7 bg-gold" : "w-1.5 bg-white/60"}`} />
              </button>
            ))}
          </div>
          <div className={`flex items-center gap-3 text-white ${postersOnly ? "max-md:hidden" : ""}`}>
            <span className="text-xs tracking-[0.15em] tabular-nums">
              {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
              className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/90 text-ink hover:bg-white"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next slide"
              className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/90 text-ink hover:bg-white"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
