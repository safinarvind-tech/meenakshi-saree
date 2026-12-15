/**
 * Main menu, from the design handoff (Dec 2026).
 * Kurtis, Women's, Men's and Swamy gifting link to categories the shop will add later: create a category in
 * Admin → Categories with exactly the name below and its products appear here. Until then the shop page
 * shows a friendly "coming soon" message for these (see COMING_SOON).
 */
export const NAV_LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/", label: "Home" },
  { href: "/shop?sort=new", label: "New arrivals" },
  { href: "/shop?category=sarees", label: "Sarees" },
  { href: "/shop?category=kurtis", label: "Kurtis" },
  { href: "/shop?category=womens-wear", label: "Women's" },
  { href: "/shop?category=mens-wear", label: "Men's" },
  { href: "/shop?category=swamy-gifting-collections", label: "Swamy gifting collections" },
  { href: "/our-story", label: "About us" },
];

/** Categories in the menu that may not exist yet. Key = web address the admin's category name creates. */
export const COMING_SOON: Record<string, { title: string; name: string }> = {
  kurtis: { title: "Kurtis", name: "Kurtis" },
  "womens-wear": { title: "Women's wear", name: "Women's Wear" },
  "mens-wear": { title: "Men's wear", name: "Men's Wear" },
  "swamy-gifting-collections": { title: "Swamy gifting collections", name: "Swamy Gifting Collections" },
};

/** Shown in the top bar above the header. */
export const ANNOUNCEMENT = "Free insured delivery above ₹5,000 · Silk Mark certified · Video-call shopping, 10 am – 8 pm";
