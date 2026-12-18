"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Boxes, ExternalLink, KeyRound, LayoutDashboard, LogOut, Menu, Package, ShoppingCart, X } from "lucide-react";
import { logout } from "@/app/admin/(auth)/login/actions";
import { AFTER_MENU, WEBSITE_EDIT_MENU, isActive } from "./menu";

const TABS = [
  { href: "/admin", label: "Home", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/stock", label: "Stock", icon: Boxes },
];
const MORE = [...AFTER_MENU, { href: "/admin/account", label: "My account", icon: KeyRound }];

function Bar({ pathname }: { pathname?: string }) {
  const [open, setOpen] = useState(false);
  const moreActive = [...WEBSITE_EDIT_MENU, ...MORE].some((m) => isActive(pathname, m.href));

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <div
        className={`fixed inset-x-3 z-50 max-h-[calc(100dvh-120px)] overflow-y-auto rounded-3xl bg-white p-2 shadow-2xl transition-all duration-200 lg:hidden ${
          open ? "bottom-[calc(84px+env(safe-area-inset-bottom))] opacity-100" : "pointer-events-none bottom-16 opacity-0"
        }`}
        role="menu"
      >
        <p className="px-4 pt-2 pb-1 text-xs font-medium tracking-wide text-muted uppercase">Website edit</p>
        <div className="grid grid-cols-2">
          {WEBSITE_EDIT_MENU.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[15px] ${isActive(pathname, href) ? "bg-soft font-medium" : "active:bg-mist"}`}
            >
              <Icon className="size-[18px] shrink-0 text-plum" strokeWidth={1.6} /> {label}
            </Link>
          ))}
        </div>
        <div className="mt-1 border-t border-line pt-1" />
        {MORE.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base ${isActive(pathname, href) ? "bg-soft font-medium" : "active:bg-mist"}`}
          >
            <Icon className="size-5 text-plum" strokeWidth={1.6} /> {label}
          </Link>
        ))}
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base active:bg-mist">
          <ExternalLink className="size-5 text-plum" strokeWidth={1.6} /> View store
        </Link>
        <form action={logout} className="border-t border-line mt-1 pt-1">
          <button className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-base text-danger active:bg-mist">
            <LogOut className="size-5" strokeWidth={1.6} /> Sign out
          </button>
        </form>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-plum pb-[env(safe-area-inset-bottom)] text-paper lg:hidden" aria-label="Admin">
        <div className="grid grid-cols-5">
          {TABS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href) && !open;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`flex flex-col items-center gap-1 py-2.5 text-xs ${active ? "text-white" : "text-paper/60"}`}
              >
                <span className={`rounded-full px-4 py-1 transition-colors ${active ? "bg-white/15" : ""}`}>
                  <Icon className="size-5" strokeWidth={1.7} />
                </span>
                {label}
              </Link>
            );
          })}
          <button
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className={`flex flex-col items-center gap-1 py-2.5 text-xs ${open || moreActive ? "text-white" : "text-paper/60"}`}
          >
            <span className={`rounded-full px-4 py-1 transition-colors ${open || moreActive ? "bg-white/15" : ""}`}>
              {open ? <X className="size-5" strokeWidth={1.7} /> : <Menu className="size-5" strokeWidth={1.7} />}
            </span>
            More
          </button>
        </div>
      </nav>
    </>
  );
}

function ActiveBar() {
  return <Bar pathname={usePathname()} />;
}

/** Bottom tab bar for the admin on phones and tablets. */
export function AdminMobileNav() {
  return (
    <Suspense fallback={<Bar />}>
      <ActiveBar />
    </Suspense>
  );
}
