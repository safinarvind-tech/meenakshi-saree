"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ChevronRight, Menu, MessageCircle, Minus, Plus, Search, ShoppingBag, UserRound, Video, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cartCount, useCart } from "@/lib/cart-store";
import { useMounted } from "@/lib/use-mounted";
import { navLinks, type NavLink } from "@/lib/nav";

// Header text style from the design handoff: Jost 400 · 12px · uppercase · tracking 0.13em
const navText = "text-xs tracking-[0.13em] uppercase";

type LinksProps = { links: NavLink[]; linkClass: string; activeClass: string; idleClass?: string; onNavigate?: () => void };
type Active = (href: string) => boolean;

/** A link counts as current when it, or one of its sub-categories, is the page being shown. */
const isCurrent = (l: NavLink, active?: Active) => !!active && (active(l.href) || (l.children ?? []).some((c) => active(c.href)));

/** Desktop menu. Items with sub-pages open a list on hover (or keyboard focus); the word itself still opens its page. */
function Links({ links, linkClass, activeClass, idleClass = "", onNavigate, active }: LinksProps & { active?: Active }) {
  return links.map((l) => {
    const kids = l.children ?? [];
    const link = (
      <Link
        href={l.href}
        onClick={onNavigate}
        aria-current={active?.(l.href) ? "page" : undefined}
        aria-haspopup={kids.length > 0 ? "true" : undefined}
        className={`${linkClass} ${isCurrent(l, active) ? activeClass : idleClass}`}
      >
        {l.label}
      </Link>
    );
    if (kids.length === 0) return <div key={l.href}>{link}</div>;
    return (
      <div key={l.href} className="group relative">
        {link}
        <div className="invisible absolute top-full left-1/2 z-20 -translate-x-1/2 pt-3 opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
          <ul className="min-w-56 border-t-2 border-gold bg-white py-3 text-ink shadow-[0_18px_40px_rgba(42,30,26,0.18)]">
            {l.allLabel && (
              <li>
                <Link href={l.href} onClick={onNavigate} className="block px-6 py-2.5 text-[15px] font-medium whitespace-nowrap hover:bg-tint hover:text-plum">
                  {l.allLabel}
                </Link>
              </li>
            )}
            {kids.map((k) => (
              <li key={k.href}>
                <Link
                  href={k.href}
                  onClick={onNavigate}
                  aria-current={active?.(k.href) ? "page" : undefined}
                  className={`block px-6 py-2.5 text-[15px] whitespace-nowrap hover:bg-tint hover:text-plum ${active?.(k.href) ? "text-plum" : ""}`}
                >
                  {k.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  });
}

/** Phone menu: categories with sub-categories open with a + button. */
function DrawerLinks({ links, linkClass, activeClass, onNavigate, active }: LinksProps & { active?: Active }) {
  const [open, setOpen] = useState<string | null>(null);
  return links.map((l) => {
    const current = isCurrent(l, active);
    const kids = l.children ?? [];
    const expanded = open === l.href;
    return (
      <div key={l.href} className="border-b border-line">
        <div className="flex items-center">
          <Link
            href={l.href}
            onClick={onNavigate}
            aria-current={active?.(l.href) ? "page" : undefined}
            className={`${linkClass} flex-1 ${current ? activeClass : ""}`}
          >
            {l.label}
          </Link>
          {kids.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(expanded ? null : l.href)}
              aria-expanded={expanded}
              aria-label={`${expanded ? "Hide" : "Show"} ${l.label} types`}
              className="grid size-11 shrink-0 cursor-pointer place-items-center text-muted"
            >
              {expanded ? <Minus className="size-4" /> : <Plus className="size-4" />}
            </button>
          ) : (
            <ChevronRight className="mr-3.5 size-4 shrink-0 text-muted" />
          )}
        </div>
        {expanded && (
          <div className="mb-3 ml-1 grid gap-0.5 border-l border-line pl-4">
            {l.allLabel && (
              <Link href={l.href} onClick={onNavigate} className="py-2.5 text-[15px] text-ink">
                {l.allLabel}
              </Link>
            )}
            {kids.map((k) => (
              <Link
                key={k.href}
                href={k.href}
                onClick={onNavigate}
                aria-current={active?.(k.href) ? "page" : undefined}
                className={`py-2.5 text-[15px] ${active?.(k.href) ? "text-plum" : "text-muted"}`}
              >
                {k.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  });
}

function useActive(): Active {
  const pathname = usePathname();
  const params = useSearchParams();
  return (href: string) => {
    const [path, query = ""] = href.split("?");
    if (path !== pathname) return false;
    const want = new URLSearchParams(query);
    return (want.get("category") ?? null) === params.get("category") && (want.get("sort") ?? null) === params.get("sort");
  };
}

/** Highlights the current page. Reads search params, so it renders inside <Suspense>. */
function ActiveLinks(props: LinksProps) {
  return <Links {...props} active={useActive()} />;
}
function ActiveDrawerLinks(props: LinksProps) {
  return <DrawerLinks {...props} active={useActive()} />;
}
function MobileLinks(props: LinksProps) {
  return (
    <Suspense fallback={<DrawerLinks {...props} />}>
      <ActiveDrawerLinks {...props} />
    </Suspense>
  );
}

function NavLinks(props: LinksProps) {
  return (
    <Suspense fallback={<Links {...props} />}>
      <ActiveLinks {...props} />
    </Suspense>
  );
}

function SearchBox({ id, autoFocus, inputRef }: { id: string; autoFocus?: boolean; inputRef?: React.Ref<HTMLInputElement> }) {
  return (
    <form action="/shop" role="search" className="flex border border-line bg-white focus-within:border-plum">
      <label htmlFor={id} className="sr-only">
        Search the shop
      </label>
      <input
        ref={inputRef}
        id={id}
        name="q"
        type="search"
        enterKeyHint="search"
        autoFocus={autoFocus}
        placeholder="Search sarees, kurtis, shirts, colours"
        className="h-12 min-w-0 flex-1 bg-white px-4 text-base text-ink outline-none"
      />
      <button aria-label="Search" className="grid w-12 shrink-0 cursor-pointer place-items-center text-plum">
        <Search className="size-[18px]" strokeWidth={1.8} />
      </button>
    </form>
  );
}

const iconButton = "relative grid size-11 shrink-0 place-items-center text-white transition-colors hover:text-gold-light";

export function Header({ links = navLinks() }: { links?: NavLink[] }) {
  const items = useCart((s) => s.items);
  const mounted = useMounted();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const count = mounted ? cartCount(items) : 0;
  const close = () => {
    setMenu(false);
    setSearch(false);
  };

  // Close panels with Escape; stop the page behind the menu from scrolling.
  useEffect(() => {
    if (!menu && !search) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    if (menu) document.body.style.overflow = "hidden";
    if (search) searchInput.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menu, search]);

  return (
    <header className="sticky top-0 z-40">
      <div className="relative z-10 bg-aubergine pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-2 px-3 sm:px-6 xl:gap-3 xl:px-8 min-[1440px]:px-10">
          {/* Phones & tablets: menu button on the left */}
          <button
            type="button"
            className={`${iconButton} xl:hidden`}
            onClick={() => {
              setSearch(false);
              setMenu((v) => !v);
            }}
            aria-expanded={menu}
            aria-label="Menu"
          >
            {menu ? <X className="size-[22px]" strokeWidth={1.6} /> : <Menu className="size-[22px]" strokeWidth={1.6} />}
          </button>

          <Link href="/" className="flex min-w-0 shrink-0 items-center max-xl:mx-auto" onClick={close} aria-label="Sri Meenakshi Silk House, home">
            <Logo />
          </Link>

          <nav className="hidden flex-1 items-center justify-center xl:flex" aria-label="Main">
            <NavLinks
              links={links}
              linkClass={`text-xs tracking-[0.09em] uppercase border-b px-1.5 py-2 whitespace-nowrap transition-colors hover:text-gold-light min-[1440px]:px-3 min-[1440px]:tracking-[0.13em]`}
              activeClass="border-gold-light text-gold-light"
              idleClass="border-transparent"
            />
          </nav>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              className={iconButton}
              onClick={() => {
                setMenu(false);
                setSearch((v) => !v);
              }}
              aria-expanded={search}
              aria-label={search ? "Close search" : "Search"}
            >
              {search ? <X className="size-5" strokeWidth={1.6} /> : <Search className="size-5" strokeWidth={1.6} />}
            </button>
            <Link href="/account" className={`${iconButton} max-sm:hidden`} aria-label="My account" onClick={close}>
              <UserRound className="size-5" strokeWidth={1.6} />
            </Link>
            <Link href="/cart" className={iconButton} aria-label={`Bag, ${count} items`} onClick={close}>
              <ShoppingBag className="size-5" strokeWidth={1.6} />
              {count > 0 && (
                <span className="absolute top-1 right-0.5 grid size-[18px] place-items-center rounded-full bg-gold text-[11px] font-semibold text-royal">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {search && (
        <>
          <div className="fixed inset-0 bg-ink/30" onClick={close} aria-hidden />
          <div className="absolute inset-x-0 top-full border-b border-line bg-mist px-4 py-4 shadow-lg sm:px-6">
            <div className="mx-auto max-w-2xl">
              <SearchBox id="search-panel" inputRef={searchInput} />
            </div>
          </div>
        </>
      )}

      {menu && (
        <>
          <div className="fixed inset-0 bg-ink/30 backdrop-blur-[2px] xl:hidden" onClick={close} aria-hidden />
          <nav
            className="absolute inset-x-0 top-full flex max-h-[calc(100dvh-68px)] flex-col overflow-y-auto bg-white px-5 pt-2 pb-5 shadow-xl xl:hidden"
            aria-label="Mobile"
          >
            <MobileLinks links={links} linkClass={`${navText} block py-4 text-[13px] text-ink`} activeClass="text-plum!" onNavigate={close} />
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Link
                href="/video-call"
                onClick={close}
                className={`${navText} flex min-h-12 items-center justify-center gap-2 bg-plum px-4 font-medium text-white`}
              >
                <Video className="size-4" strokeWidth={1.6} /> Book a video call
              </Link>
              <Link
                href="/contact"
                onClick={close}
                className={`${navText} flex min-h-12 items-center justify-center gap-2 border border-ink px-4 font-medium text-ink`}
              >
                <MessageCircle className="size-4" strokeWidth={1.6} /> Contact us
              </Link>
            </div>
            <Link
              href="/account"
              onClick={close}
              className={`${navText} mt-2 flex min-h-12 items-center justify-center gap-2 border border-line px-4 font-medium text-ink`}
            >
              <UserRound className="size-4" strokeWidth={1.6} /> My account · Log in
            </Link>
            <Link href="/blog" onClick={close} className="mt-4 self-center py-2 text-sm text-muted underline underline-offset-4">
              Read our blog
            </Link>
          </nav>
        </>
      )}
    </header>
  );
}
