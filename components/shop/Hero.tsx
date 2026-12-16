import { getActiveBanners } from "@/lib/catalog";
import { variantUrl } from "@/lib/image-variants";
import { HeroSlider, HERO_HEIGHT, type Slide } from "@/components/shop/HeroSlider";

/**
 * Shown until the shop switches on banners of its own in Admin → Banners.
 * Wording for slides 2–4 follows the design handoff; the shop can replace them with its own banners.
 */
const DEFAULT_SLIDES: Slide[] = [
  {
    layout: "photo",
    title: "Silk that feels like home.",
    subtitle: "Handwoven Kanchipuram silks, made slowly by weaver families we have known for fifty years.",
    buttonText: "Shop the edit",
    link: "/shop",
    image: "/brand/fabric-purple.jpg",
    phoneImage: "/brand/bride-trees.jpg",
  },
  {
    layout: "split",
    eyebrow: "The wedding edit",
    title: "Kanchipuram silks for the muhurtham",
    subtitle: "Bridal Kanjivarams in temple borders and pure zari, picked one by one from the looms we have worked with since 1972.",
    buttonText: "Shop bridal sarees",
    link: "/shop?category=bridal",
    image: "/brand/bride-mustard.jpg",
  },
  {
    layout: "split",
    eyebrow: "New arrivals",
    title: "Fresh from the looms this week",
    subtitle: "New Kanchipuram, Banarasi and soft silks, added as they reach our Mylapore store.",
    buttonText: "See new arrivals",
    link: "/shop?sort=new",
    image: "/brand/teal.jpg",
  },
  {
    layout: "photo",
    eyebrow: "Video call",
    title: "Shop from home, see it live",
    subtitle: "We show you sarees in daylight, side by side, so you can choose with confidence.",
    buttonText: "Book a video call",
    link: "/video-call",
    image: "/brand/stack.jpg",
    phoneImage: "/brand/studio-yellow.jpg",
  },
];

export function HeroSkeleton() {
  return <div className={`${HERO_HEIGHT} bg-plum`} />;
}

/** Homepage banners as a slideshow. Every banner switched on in the admin is a slide. */
export async function Hero() {
  const banners = await getActiveBanners();
  const slides: Slide[] =
    banners.length > 0
      ? banners.map((b) => ({
          layout: b.kind === "AD" ? "ad" : "photo",
          title: b.title,
          subtitle: b.subtitle ?? undefined,
          buttonText: b.buttonText ?? undefined,
          link: b.link,
          image: b.image,
          phoneImage: b.phoneImage ?? undefined,
        }))
      : DEFAULT_SLIDES;
  // Phones load the 1200px copy of the phone photo (or of the main photo)
  return <HeroSlider slides={slides.map((s) => ({ ...s, phoneSrc: variantUrl(s.phoneImage ?? s.image, 1200) }))} />;
}
