"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ChevronDown, ExternalLink, PencilRuler } from "lucide-react";
import { AFTER_MENU, MAIN_MENU, WEBSITE_EDIT_MENU, isActive, type MenuItem } from "./menu";

function Item({ item, active, inset = false }: { item: MenuItem; active: boolean; inset?: boolean }) {
  const { href, label, icon: Icon } = item;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-base transition-colors ${inset ? "py-2 pl-6 text-[15px]" : ""} ${
        active ? "bg-white/15 text-white" : "text-paper/75 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={1.6} />
      {label}
    </Link>
  );
}

function Items({ pathname }: { pathname?: string }) {
  const inWebsite = WEBSITE_EDIT_MENU.some((m) => isActive(pathname, m.href));
  const [open, setOpen] = useState(inWebsite);
  const shown = open || inWebsite;
  return (
    <nav className="space-y-1">
      {MAIN_MENU.map((m) => (
        <Item key={m.href} item={m} active={isActive(pathname, m.href)} />
      ))}
      <button
        type="button"
        onClick={() => setOpen(!shown)}
        aria-expanded={shown}
        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-base transition-colors ${
          inWebsite ? "text-white" : "text-paper/75 hover:bg-white/10 hover:text-white"
        }`}
      >
        <PencilRuler className="size-[18px]" strokeWidth={1.6} />
        Website edit
        <ChevronDown className={`ml-auto size-4 transition-transform ${shown ? "rotate-180" : ""}`} />
      </button>
      {shown && (
        <div className="space-y-0.5 border-l border-white/15 ml-5">
          {WEBSITE_EDIT_MENU.map((m) => (
            <Item key={m.href} item={m} active={isActive(pathname, m.href)} inset />
          ))}
        </div>
      )}
      {AFTER_MENU.map((m) => (
        <Item key={m.href} item={m} active={isActive(pathname, m.href)} />
      ))}
      <Link href="/" target="_blank" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-base text-paper/75 hover:text-white">
        <ExternalLink className="size-[18px]" strokeWidth={1.6} /> View store
      </Link>
    </nav>
  );
}

function ActiveItems() {
  const pathname = usePathname();
  // A fresh menu per section, so "Website edit" opens by itself on its pages
  const inWebsite = WEBSITE_EDIT_MENU.some((m) => isActive(pathname, m.href));
  return <Items key={inWebsite ? "website" : "other"} pathname={pathname} />;
}

/** The current-page highlight reads the URL, so it streams in inside <Suspense>. */
export function AdminNav() {
  return (
    <Suspense fallback={<Items />}>
      <ActiveItems />
    </Suspense>
  );
}
