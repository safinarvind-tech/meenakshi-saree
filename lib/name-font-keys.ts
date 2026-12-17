/** Font choices for the family names on Our Story (styles in lib/name-fonts.ts). */
export const NAME_FONT_KEYS = ["cinzel", "playfair", "greatvibes", "marcellus"] as const;
export type NameFontKey = (typeof NAME_FONT_KEYS)[number];
