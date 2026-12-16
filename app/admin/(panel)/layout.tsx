import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminUser } from "@/components/admin/AdminUser";
import { AdminMobileNav } from "@/components/admin/AdminMobileNav";
import { Logo } from "@/components/Logo";
import Link from "next/link";
import { Search } from "lucide-react";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-theme flex min-h-screen bg-mist">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-plum p-5 text-paper lg:flex">
        <div className="mb-8 px-2">
          <Logo small />
          <p className="mt-2 text-sm text-gold-light">Admin</p>
        </div>
        <form action="/admin/search" role="search" className="relative mb-4">
          <label htmlFor="admin-search" className="sr-only">Search the admin</label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-paper/60" />
          <input id="admin-search" name="q" type="search" placeholder="Search…" className="w-full rounded-xl bg-white/10 py-2.5 pr-3 pl-9 text-sm text-paper placeholder:text-paper/60 outline-none focus:bg-white/15 focus:ring-1 focus:ring-gold-light" />
        </form>
        <AdminNav />
        <div className="mt-auto">
          <Suspense fallback={null}>
            <AdminUser />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 bg-plum/95 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 text-paper backdrop-blur lg:hidden">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Logo small />
          </Link>
          <Link href="/admin/search" aria-label="Search the admin" className="ml-auto grid size-9 place-items-center rounded-full bg-white/10">
            <Search className="size-[18px]" />
          </Link>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-gold-light">Admin</span>
        </header>
        <div className="mx-auto max-w-7xl px-4 pt-5 pb-[calc(96px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-8 lg:pb-8">{children}</div>
        <AdminMobileNav />
      </div>
    </div>
  );
}
