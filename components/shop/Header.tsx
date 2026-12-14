"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Menu, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cartCount, useCart } from "@/lib/cart-store";
import { useMounted } from "@/lib/use-mounted";

const LINKS = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?category=kanchipuram", label: "Kanchipuram" },
  { href: "/shop?category=bridal", label: "Bridal" },
  { href: "/shop?category=soft-silk", label: "Soft silk" },
  { href: "/video-call", label: "Video call" },
  { href: "/our-story", label: "Our story" },
  { href: "/blog", label: "Blog" },
];

type LinksProps = { linkClass: string; activeClass: string; idleClass?: string; onNavigate?: () => void };

function Links({ linkClass, activeClass, idleClass = "", onNavigate, active }: LinksProps & { active?: (href: string) => boolean }) {
  return LINKS.map((l) => (
    <Link key={l.href} href={l.href} onClick={onNavigate} className={`${linkClass} ${active?.(l.href) ? activeClass : idleClass}`}>
      {l.label}
    </Link>
  ));
}

/** Highlights the current page. Reads search params, so it renders inside <Suspense>. */
function ActiveLinks(props: LinksProps) {
  const pathname = usePathname();
  const category = useSearchParams().get("category");
  const active = (href: string) => {
    const [path, query] = href.split("?");
    if (path === "/blog") return pathname.startsWith("/blog");
    return path === pathname &&(query ? new URLSearchParams(query).get("category") : null) === category;
  };
  return <Links {...props} active={active} />;
}

function NavLinks(props: LinksProps) {
  return (
    <Suspense fallback={<Links {...props} />}>
      <ActiveLinks {...props} />
    </Suspense>
  );
}

function SearchBox({ id, className }: { id: string; className: string }) {
  return (
    <form action="/shop" role="search" className={`border border-line focus-within:border-plum ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search sarees
      </label>
      <input id={id} name="q" type="search" enterKeyHint="search" placeholder="Search sarees" className="h-11 min-w-0 flex-1 bg-white px-3 text-base text-ink outline-none" />
      <button aria-label="Search" className="grid w-11 shrink-0 cursor-pointer place-items-center text-plum">
        <Search className="size-[18px]" strokeWidth={1.8} />
      </button>
    </form>
  );
}

export function Header() {
  const items = useCart((s) => s.items);
  const mounted = useMounted();
  const [open, setOpen] = useState(false);
  const count = mounted ? cartCount(items) : 0;

  // Close the menu with Escape and stop the page behind it from scrolling.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40">
      <div className="relative z-10 bg-plum text-white pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-10">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          <NavLinks linkClass="border-b-2 px-3 py-2 text-base whitespace-nowrap transition-colors hover:border-gold-light" activeClass="border-gold-light" idleClass="border-transparent" />
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SearchBox id="search-desktop" className="hidden w-52 bg-white xl:flex" />
          <Link href="/cart" className="btn-gold relative h-11 w-11 rounded-none px-0 sm:w-auto sm:px-5" aria-label={`Bag, ${count} items`}>
            <ShoppingBag className="size-[18px]" strokeWidth={1.6} />
            <span className="hidden sm:inline">Bag · {count}</span>
            {count > 0 && (
              <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-white text-xs font-semibold text-plum sm:hidden">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="grid size-11 place-items-center border border-white/40 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Menu"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      </div>

      {open && (
        <>
          <div className="fixed inset-0 bg-ink/30 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} aria-hidden />
          <nav
            className="absolute inset-x-0 top-full flex max-h-[calc(100dvh-100px)] flex-col overflow-y-auto bg-white p-3 shadow-xl lg:hidden"
            aria-label="Mobile"
          >
            <SearchBox id="search-menu" className="mb-2 flex" />
            <NavLinks linkClass="px-4 py-3.5 text-[17px] active:bg-soft" activeClass="bg-soft" onNavigate={() => setOpen(false)} />
            <div className="mt-2 border-t border-line pt-3">
              <Link href="/contact" onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 bg-soft px-4 py-3 text-base">
                <MessageCircle className="size-4" strokeWidth={1.6} /> Contact
              </Link>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
