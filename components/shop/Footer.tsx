import Link from "next/link";
import { cacheLife } from "next/cache";
import { MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ABOUT_LINKS, type NavCategory } from "@/lib/nav";
import { STORE_DEFAULTS, mapsHref, prettyPhone, telHref, whatsappHref, type StoreInfo } from "@/lib/store";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YouTubeIcon } from "@/components/shop/SocialIcons";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const FALLBACK_SHOP: NavCategory[] = [
  { name: "Sarees", label: "Sarees", slug: "sarees", children: [] },
  { name: "Kurtis", label: "Kurtis", slug: "kurtis", children: [] },
  { name: "Women's Wear", label: "Women's", slug: "womens-wear", children: [] },
  { name: "Men's Wear", label: "Men's", slug: "mens-wear", children: [] },
  { name: "Swamy Gifting Collections", label: "Swamy Gifting Collections", slug: "swamy-gifting-collections", children: [] },
];

const SUPPORT = [
  { href: "/contact", label: "Contact Us" },
  { href: "/policies/shipping", label: "Shipping Information" },
  { href: "/policies/returns", label: "Returns & Exchanges" },
  { href: "/faq", label: "FAQs" },
];

const LEGAL = [
  { href: "/policies/privacy", label: "Privacy Policy" },
  { href: "/policies/terms", label: "Terms of Use" },
  { href: "/policies/shipping", label: "Shipping Policy" },
  { href: "/policies/returns", label: "Refund Policy" },
];

const heading = "mb-3 text-xs font-medium tracking-[0.18em] text-gold-light uppercase";
const link = "inline-block py-1.5 text-[14.5px] text-[#e3dccb] transition-colors hover:text-white";

/** Footer from the design handoff. Shop and About us list the same pages as the top menu. */
export function Footer({ categories = FALLBACK_SHOP, store = STORE_DEFAULTS }: { categories?: NavCategory[]; store?: StoreInfo }) {
  const columns = [
    {
      title: "Shop",
      links: [...categories.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name ?? c.label })), { href: "/shop?sort=new", label: "New Arrivals" }],
    },
    { title: "Customer support", links: SUPPORT },
    { title: "About us", links: ABOUT_LINKS.map((l) => ({ ...l, label: l.label.replace(/\b\w/g, (m) => m.toUpperCase()) })) },
  ];
  const social = [
    { href: store.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: whatsappHref(store.whatsapp), label: "WhatsApp", Icon: WhatsAppIcon },
    { href: store.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: store.youtubeUrl, label: "YouTube", Icon: YouTubeIcon },
  ].filter((s) => s.href);

  return (
    <footer className="mt-16 bg-aubergine text-white sm:mt-24">
      <div className="saree-border" aria-hidden />
      <div className="wrap pt-12 pb-[max(32px,env(safe-area-inset-bottom))] sm:pt-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] lg:gap-10">
          <div className="col-span-2 min-w-0 sm:col-span-4 lg:col-span-1">
            <Link href="/" aria-label="Sri Meenakshi Silk House, home" className="inline-block">
              <Logo />
            </Link>
            <address className="mt-5 space-y-3 text-[14.5px] leading-relaxed text-[#e3dccb] not-italic">
              <a href={mapsHref(store.address)} target="_blank" rel="noopener noreferrer" className="flex max-w-sm gap-2.5 hover:text-white">
                <MapPin className="mt-1 size-4 shrink-0 text-gold" strokeWidth={1.6} />
                <span>{store.address}</span>
              </a>
              <a href={telHref(store.phone)} className="flex items-center gap-2.5 hover:text-white">
                <Phone className="size-4 shrink-0 text-gold" strokeWidth={1.6} />
                <span>Phone: {prettyPhone(store.phone)}</span>
              </a>
            </address>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="min-w-0">
              <h3 className={heading}>{col.title}</h3>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className={link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="min-w-0">
            <h3 className={heading}>Connect with us</h3>
            <ul>
              {social.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 py-1.5 text-[14.5px] text-[#e3dccb] transition-colors hover:text-white">
                    <Icon className="size-4 shrink-0" /> {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[13px] text-white/70 sm:flex-row sm:items-center">
          <span>
            © <CurrentYear /> Sri Meenakshi Silk House. All rights reserved.
          </span>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {LEGAL.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="inline-block py-1 hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
