import Link from "next/link";
import { cacheLife } from "next/cache";
import { NewsletterForm } from "./NewsletterForm";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/shop?category=kanchipuram", label: "Kanchipuram" },
      { href: "/shop?category=banarasi", label: "Banarasi" },
      { href: "/shop?category=soft-silk", label: "Soft silk" },
      { href: "/shop?category=bridal", label: "Bridal" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/policies/shipping", label: "Shipping" },
      { href: "/policies/returns", label: "Returns & exchanges" },
      { href: "/saree-care", label: "Saree care" },
      { href: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "Visit",
    links: [
      { href: "/video-call", label: "Video-call shopping" },
      { href: "/our-story", label: "Our story" },
      { href: "/blog", label: "Blog" },
      { href: "/policies/privacy", label: "Privacy policy" },
      { href: "/policies/terms", label: "Terms of use" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-16 bg-aubergine text-white sm:mt-24">
      <div className="saree-border" aria-hidden />
      <div className="wrap pt-12 pb-[max(32px,env(safe-area-inset-bottom))]">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-12">
        <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-1">
          <h2 className="h-display text-3xl text-white!">Be the first to see new sarees</h2>
          <NewsletterForm />
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="min-w-0">
            <h3 className="mb-2 font-serif text-lg text-gold-light">{col.title}</h3>
            <ul>
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block py-2 text-base text-white/85 hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-14 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-sm text-white/75 sm:flex-row">
        <span>
          © <CurrentYear /> Sri Meenakshi Silk House
        </span>
        <span>Silk Mark Certified · Free shipping above ₹5,000</span>
      </div>
      </div>
    </footer>
  );
}
