/**
 * Main menu, from the design handoff (Dec 2026):
 * Shop all · Home · New arrivals · <main categories from Admin → Categories> · About us.
 * The categories in the middle, their order and the short menu names all come from the admin.
 */
export type NavLink = { href: string; label: string; children?: { href: string; label: string }[] };
export type NavCategory = { label: string; slug: string; children: { name: string; slug: string }[] };

/** Used while the categories load, and if the database can't be reached. */
const FALLBACK_CATEGORIES: NavCategory[] = [
  { label: "Sarees", slug: "sarees", children: [] },
  { label: "Kurtis", slug: "kurtis", children: [] },
  { label: "Women's", slug: "womens-wear", children: [] },
  { label: "Men's", slug: "mens-wear", children: [] },
  { label: "Swamy gifting collections", slug: "swamy-gifting-collections", children: [] },
];

export function navLinks(categories: NavCategory[] = FALLBACK_CATEGORIES): NavLink[] {
  return [
    { href: "/shop", label: "Shop all" },
    { href: "/", label: "Home" },
    { href: "/shop?sort=new", label: "New arrivals" },
    ...categories.map((c) => ({
      href: `/shop?category=${c.slug}`,
      label: c.label,
      children: c.children.map((s) => ({ href: `/shop?category=${s.slug}`, label: s.name })),
    })),
    { href: "/our-story", label: "About us" },
  ];
}

/** Menu categories the shop may have deleted. Key = category web address. */
export const COMING_SOON: Record<string, { title: string }> = {
  kurtis: { title: "Kurtis" },
  "womens-wear": { title: "Women's wear" },
  "mens-wear": { title: "Men's wear" },
  "swamy-gifting-collections": { title: "Swamy gifting collections" },
};

/** Shown in the top bar above the header. */
export const ANNOUNCEMENT = "Free insured delivery above ₹5,000 · Silk Mark certified · Video-call shopping, 10 am – 8 pm";
