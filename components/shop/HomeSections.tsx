import Image from "next/image";
import Link from "next/link";
import { Video } from "lucide-react";
import { getStoreInfo, getTestimonials, whatsappHref } from "@/lib/store";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YouTubeIcon } from "@/components/shop/SocialIcons";
import { StoriesCarousel } from "@/components/shop/StoriesCarousel";

const eyebrow = "text-xs font-medium tracking-[0.2em] text-plum uppercase";
const heading = "h-display mt-3 text-[30px] leading-[1.15] text-balance sm:text-[42px]";
const body = "mt-4 text-[15px] leading-[1.65] text-muted sm:mt-5";
const whatsappBtn = "btn bg-whatsapp text-[13px] tracking-[0.12em] text-white uppercase hover:brightness-95";

// ───── Video call (wording from the change request, 16 Dec 2026) ─────

const STEPS = [
  { n: "01", title: "Say hello", text: "Start with a simple conversation." },
  { n: "02", title: "Get inspired", text: "See things from a new perspective." },
  { n: "03", title: "Make your move", text: "Move forward with confidence." },
];

/** Homepage sections alternate between these two backgrounds (ivory and sandal). */
export type Tone = "mist" | "soft";
export const TONE_BG: Record<Tone, string> = { mist: "bg-mist", soft: "bg-soft" };

export function VideoCallSection({ tone = "mist" }: { tone?: Tone }) {
  return (
    <section className={`${TONE_BG[tone]} py-14 sm:py-[88px]`}>
      <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        {/* Saree stack with a phone showing a live call */}
        <div className="relative mr-10 sm:mr-20 lg:mr-14">
          <div className="relative aspect-[4/3.4] overflow-hidden rounded-[20px] bg-soft">
            <Image src="/brand/stack.jpg" alt="Folded silk sarees with gold zari borders" fill sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover" />
          </div>
          <div className="absolute -right-10 -bottom-6 w-[38%] max-w-[210px] rounded-[26px] border-[5px] border-ink bg-ink shadow-[0_24px_50px_rgba(42,30,26,0.35)] sm:-right-20 lg:-right-14">
            <div className="relative aspect-[9/17] overflow-hidden rounded-[20px]">
              <Image src="/brand/teal.jpg" alt="" fill sizes="210px" className="object-cover object-top" />
              <span className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded bg-plum px-2 py-1 text-[10px] font-medium tracking-[0.12em] text-white uppercase">
                <span className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" /> Live
              </span>
            </div>
          </div>
        </div>

        <div>
          <p className={eyebrow}>Meet us from anywhere</p>
          <h2 className={heading}>Everything you need, brought closer to you.</h2>
          <p className={body}>
            Book a video call and let us take you through the experience. Meet our team, explore our offerings, discuss your preferences and
            get answers to everything you&apos;d like to know. No rush, no pressure. We&apos;re here to help.
          </p>
          <ol className="mt-7 grid gap-5 border-y border-line py-6 sm:grid-cols-3 sm:gap-6">
            {STEPS.map((s) => (
              <li key={s.n}>
                <span className="font-serif text-3xl text-plum">{s.n}</span>
                <p className="mt-1 text-xs font-medium tracking-[0.14em] text-ink uppercase">{s.title}</p>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <Link href="/video-call" className="btn-primary mt-7 w-full text-[13px] tracking-[0.12em] uppercase sm:w-auto">
            <Video className="size-[18px]" /> Book a video call
          </Link>
        </div>
      </div>
    </section>
  );
}

// ───── From our customers ─────

export async function StoriesSection({ tone = "soft" }: { tone?: Tone }) {
  const [stories, store] = await Promise.all([getTestimonials(), getStoreInfo()]);
  return (
    <section className={`overflow-hidden ${TONE_BG[tone]} py-14 sm:py-[88px]`}>
      <div className="wrap">
        <p className={eyebrow}>From our customers</p>
        <h2 className={heading}>Worn, loved &amp; shared with us.</h2>
        <p className={`${body} max-w-2xl`}>
          Behind every connection is a story worth sharing. Explore the experiences and moments that bring us together.
        </p>
        <div className="mt-8 sm:mt-10">
          {stories.length > 0 ? (
            <StoriesCarousel stories={stories} />
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-10 text-center">
              <p className="font-serif text-2xl italic">Wore one of our sarees?</p>
              <p className="mx-auto mt-2 max-w-md text-[15px] text-muted">Send us a photo from your special day and we would love to share it here.</p>
              <a
                href={whatsappHref(store.whatsapp, "Hi, I'd like to share a photo in my Sri Meenakshi saree.")}
                target="_blank"
                rel="noopener noreferrer"
                className={`${whatsappBtn} mt-5`}
              >
                <WhatsAppIcon className="size-[18px]" /> Share on WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ───── Stay in the loop ─────

export async function StayInTheLoopSection({ tone = "mist" }: { tone?: Tone }) {
  const store = await getStoreInfo();
  const buttons = [
    { href: store.instagramUrl, label: "Follow on Instagram", Icon: InstagramIcon, cls: "bg-plum hover:bg-plum-soft" },
    { href: store.facebookUrl, label: "Follow on Facebook", Icon: FacebookIcon, cls: "bg-[#1f4e9a] hover:brightness-110" },
    { href: store.youtubeUrl, label: "Subscribe on YouTube", Icon: YouTubeIcon, cls: "bg-[#c4302b] hover:brightness-110" },
    { href: whatsappHref(store.whatsapp), label: "Chat on WhatsApp", Icon: WhatsAppIcon, cls: "bg-whatsapp hover:brightness-95" },
  ].filter((b) => b.href);
  return (
    <section className={`${TONE_BG[tone]} py-14 sm:py-[88px]`}>
      <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <p className={eyebrow}>Stay in the loop</p>
          <h2 className={heading}>A little more inspiration, a little more discovery.</h2>
          <p className={body}>Discover our latest updates, explore fresh ideas and stay connected with everything happening around us.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {buttons.map(({ href, label, Icon, cls }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={`btn text-[13px] tracking-[0.1em] text-white uppercase ${cls}`}>
                <Icon className="size-[18px] shrink-0" /> {label}
              </a>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { src: "/brand/green-silver.jpg", pos: "object-[50%_20%]" },
            { src: "/brand/fabric-orange.jpg", pos: "object-center" },
            { src: "/brand/pink-2.jpg", pos: "object-[50%_10%]" },
          ].map((p, i) => (
            <div key={p.src} className={`relative aspect-[3/4.4] overflow-hidden rounded-[14px] bg-soft ${i === 1 ? "translate-y-6" : ""}`}>
              <Image src={p.src} alt="" fill sizes="(min-width: 1024px) 15vw, 30vw" className={`object-cover ${p.pos}`} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
