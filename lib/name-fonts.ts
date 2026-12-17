import { Cinzel, Great_Vibes, Marcellus, Playfair_Display } from "next/font/google";
import type { NameFontKey } from "@/lib/name-font-keys";

/**
 * Fonts the owner can choose for the family names on Our Story (Admin → Pages → Our story).
 * Only the chosen one is used on the page; preload is off so the others are never downloaded there.
 */
const cinzel = Cinzel({ weight: ["600"], subsets: ["latin"], display: "swap", preload: false });
const playfair = Playfair_Display({ weight: ["600"], style: ["italic"], subsets: ["latin"], display: "swap", preload: false });
const greatVibes = Great_Vibes({ weight: "400", subsets: ["latin"], display: "swap", preload: false });
const marcellus = Marcellus({ weight: "400", subsets: ["latin"], display: "swap", preload: false });

export { NAME_FONT_KEYS, type NameFontKey } from "@/lib/name-font-keys";

/** big: the name above each story · small: under the quote and on the photo card */
export const NAME_FONTS: Record<NameFontKey, { label: string; className: string; big: string; small: string }> = {
  cinzel: {
    label: "Cinzel: classic capitals, like temple inscriptions",
    className: cinzel.className,
    big: "text-[30px] leading-[1.15] tracking-[0.06em] sm:text-[40px]",
    small: "text-[19px] tracking-[0.05em]",
  },
  playfair: {
    label: "Playfair italic: elegant and bold",
    className: playfair.className,
    big: "text-[38px] leading-[1.1] sm:text-[50px]",
    small: "text-[22px]",
  },
  greatvibes: {
    label: "Great Vibes: handwritten script",
    className: greatVibes.className,
    big: "text-[46px] leading-[1.05] sm:text-[60px]",
    small: "text-[30px]",
  },
  marcellus: {
    label: "Marcellus: soft classic letters",
    className: marcellus.className,
    big: "text-[34px] leading-[1.15] sm:text-[46px]",
    small: "text-[21px]",
  },
};
