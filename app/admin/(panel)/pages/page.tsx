import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Pages" };

const PAGES = [
  { href: "/admin/sections", title: "Homepage sections", text: "Your own rows of products on the homepage." },
  { href: "/admin/product-badges", title: "Product badges", text: "Silk Mark, shipping, exchange and video call promises on every product page." },
  { href: "/admin/seo", title: "SEO", text: "Google titles, descriptions and keywords for each product." },
  { href: "/admin/pages/our-story", title: "Our story", text: "The family history, timeline and photos." },
  { href: "/admin/pages/our-store", title: "Our store", text: "The shop photo, what you will find and the video call box." },
  { href: "/admin/faqs", title: "FAQs", text: "Questions and answers on the FAQ page." },
  { href: "/admin/support", title: "Customer support", text: "Contact us, shipping, returns, privacy, terms and saree care." },
  { href: "/admin/blog", title: "Blogs", text: "Write and publish blog posts." },
  { href: "/admin/stories", title: "Customer stories", text: "Real messages from customers on the homepage." },
  { href: "/admin/store", title: "Store details", text: "Address, phone, WhatsApp and social links." },
];

export default function AdminPagesIndex() {
  return (
    <>
      <PageHeader title="Pages">Change the words and photos on the website&apos;s information pages.</PageHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        {PAGES.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:ring-1 hover:ring-plum"
          >
            <div className="flex-1">
              <p className="font-serif text-xl">{p.title}</p>
              <p className="mt-1 text-sm text-muted">{p.text}</p>
            </div>
            <ChevronRight className="size-5 text-muted" />
          </Link>
        ))}
      </div>
    </>
  );
}
