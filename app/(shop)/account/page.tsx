import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, LogOut, Package } from "lucide-react";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/customer-session";
import { formatDate, formatINR, orderNumber } from "@/lib/format";
import { PasswordForm, ProfileForm } from "@/components/shop/AccountForms";
import { logout } from "./actions";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Awaiting confirmation", cls: "bg-amber-50 text-amber-800" },
  CONFIRMED: { label: "Confirmed", cls: "bg-tint text-plum" },
  PACKED: { label: "Packed", cls: "bg-tint text-plum" },
  SHIPPED: { label: "On the way", cls: "bg-sky-50 text-sky-800" },
  DELIVERED: { label: "Delivered", cls: "bg-emerald-50 text-emerald-800" },
  CANCELLED: { label: "Cancelled", cls: "bg-mist text-muted" },
  RETURNED: { label: "Returned", cls: "bg-mist text-muted" },
};

export default function AccountPage() {
  return (
    <div className="wrap mt-6 sm:mt-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const c = await requireCustomer();
  const orders = await db.order.findMany({
    where: { customerId: c.id, placedSignedIn: true },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, number: true, createdAt: true, status: true, total: true, items: { select: { name: true, image: true }, take: 3 }, _count: { select: { items: true } } },
  });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div>
          <h1 className="h-display text-3xl leading-none sm:text-5xl">Hello, {(c.name ?? "there").split(" ")[0]}</h1>
          <p className="mt-2 text-muted">Signed in with {c.phone}</p>
        </div>
        <form action={logout}>
          <button className="btn-outline px-5 py-2.5 text-sm">
            <LogOut className="size-4" /> Log out
          </button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-2xl bg-white p-5 sm:p-7" aria-labelledby="orders-h">
          <h2 id="orders-h" className="mb-4 font-serif text-2xl">
            My orders
          </h2>
          {orders.length === 0 ? (
            <div className="py-10 text-center">
              <Package className="mx-auto size-10 text-muted" strokeWidth={1.3} />
              <p className="mt-3 text-muted">No orders yet. Orders you place while logged in will show here.</p>
              <Link href="/shop" className="btn-primary mt-5">
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((o) => {
                const s = STATUS[o.status] ?? STATUS.PENDING;
                return (
                  <li key={o.id}>
                    <Link href={`/order/${o.id}`} className="flex items-center gap-4 py-4 hover:bg-mist/40">
                      <span className="flex shrink-0 -space-x-3">
                        {o.items.map((it, i) =>
                          it.image ? (
                            <Image key={i} src={it.image} alt="" width={48} height={48} className="size-12 rounded-lg border-2 border-white object-cover" />
                          ) : (
                            <span key={i} className="size-12 rounded-lg border-2 border-white bg-mist" />
                          ),
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">
                          {orderNumber(o.number)} <span className="font-normal text-muted">· {formatDate(o.createdAt)}</span>
                        </span>
                        <span className="block truncate text-sm text-muted">
                          {o.items[0]?.name}
                          {o._count.items > 1 ? ` and ${o._count.items - 1} more` : ""}
                        </span>
                        <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs ${s.cls}`}>{s.label}</span>
                      </span>
                      <span className="shrink-0 text-right font-medium">{formatINR(o.total)}</span>
                      <ChevronRight className="size-4 shrink-0 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl bg-white p-5 sm:p-7" aria-labelledby="details-h">
            <h2 id="details-h" className="mb-4 font-serif text-2xl">
              My details
            </h2>
            <ProfileForm name={c.name ?? ""} email={c.email ?? ""} />
          </section>
          <section className="rounded-2xl bg-white p-5 sm:p-7" aria-labelledby="pass-h">
            <h2 id="pass-h" className="mb-4 font-serif text-2xl">
              Password
            </h2>
            <PasswordForm />
          </section>
        </div>
      </div>
    </>
  );
}
