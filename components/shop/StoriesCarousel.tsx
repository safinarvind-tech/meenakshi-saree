"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Story } from "@/lib/store";

const SPEED = 40; // px per second (design handoff, page 05)

/**
 * Customer stories: slow continuous scroll that loops, pauses on hover, focus and touch.
 * Arrows move one card. People who ask for reduced motion get a still row they can swipe.
 */
export function StoriesCarousel({ stories }: { stories: Story[] }) {
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const loop = stories.length >= 3;
  const items = loop ? [...stories, ...stories] : stories;

  useEffect(() => {
    if (!loop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const tick = (now: number) => {
      const el = track.current;
      const dt = Math.min(now - last, 100);
      last = now;
      if (el && !paused.current && !document.hidden) {
        carry += (SPEED * dt) / 1000;
        const step = Math.floor(carry);
        if (step > 0) {
          el.scrollLeft += step;
          carry -= step;
        }
        const half = el.scrollWidth / 2;
        if (el.scrollLeft >= half) el.scrollLeft -= half;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loop]);

  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const width = card ? card.offsetWidth + 20 : 320;
    if (loop && dir === -1 && el.scrollLeft < width) el.scrollLeft += el.scrollWidth / 2;
    el.scrollBy({ left: dir * width, behavior: "smooth" });
  };

  const resume = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pause = () => {
    clearTimeout(resume.current);
    paused.current = true;
  };
  const play = (delay = 0) => {
    clearTimeout(resume.current);
    resume.current = setTimeout(() => (paused.current = false), delay);
  };

  return (
    <div>
      <div
        ref={track}
        className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        onMouseEnter={pause}
        onMouseLeave={() => play()}
        onFocus={pause}
        onBlur={() => play()}
        onTouchStart={pause}
        onTouchEnd={() => play(3000)}
        aria-label="Customer stories"
        role="region"
      >
        {items.map((s, i) => {
          const copy = i >= stories.length;
          return (
            <figure
              key={`${s.id}-${i}`}
              data-card
              aria-hidden={copy || undefined}
              className="flex w-[78vw] max-w-[330px] shrink-0 flex-col overflow-hidden rounded-[14px] border border-line bg-white"
            >
              {s.photo && (
                <div className="relative aspect-[4/3.6] bg-soft">
                  <Image src={s.photo} alt={copy ? "" : `${s.name} in a Sri Meenakshi saree`} fill sizes="330px" className="object-cover object-[50%_25%]" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <blockquote className="font-serif text-xl leading-snug text-ink italic">“{s.quote}”</blockquote>
                <figcaption className="mt-auto pt-4">
                  <p className="text-xs font-medium tracking-[0.14em] text-ink uppercase">{s.name}</p>
                  {s.detail && <p className="mt-1 text-sm text-muted">{s.detail}</p>}
                </figcaption>
              </div>
            </figure>
          );
        })}
      </div>
      {stories.length > 1 && (
        <div className="mt-6 flex justify-end gap-2">
          {([-1, 1] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                pause();
                move(d);
                play(4000);
              }}
              aria-label={d === -1 ? "Previous story" : "Next story"}
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-ink/20 bg-white text-ink transition-colors hover:bg-ink hover:text-white"
            >
              {d === -1 ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
