/** Icons an admin can pick for a product page badge (drawn by components/shop/BadgeIcon.tsx). */
export const BADGE_ICONS = {
  certified: "Certified tick",
  truck: "Delivery van",
  exchange: "Exchange arrow",
  video: "Video camera",
  shield: "Shield",
  gift: "Gift",
  heart: "Heart",
  star: "Star",
  sparkles: "Sparkle",
  phone: "Phone",
  whatsapp: "Chat bubble",
  store: "Shop",
  wallet: "Wallet",
  scissors: "Scissors (tailoring)",
  hand: "Handmade",
} as const;
export type BadgeIconKey = keyof typeof BADGE_ICONS;
export const BADGE_ICON_KEYS = Object.keys(BADGE_ICONS) as [BadgeIconKey, ...BadgeIconKey[]];
