import Image from "next/image";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { Card, Empty, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { BannerForm } from "@/components/admin/BannerForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteBanner, hideBanner, saveBanner, showBanner } from "./actions";

export const metadata = { title: "Banners" };

export default function BannersPage() {
  return (
    <>
      <PageHeader title="Homepage banners">
        Every banner switched on plays in the homepage slideshow, newest first, changing every 6 seconds.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Banners />
      </Suspense>
    </>
  );
}

async function Banners() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const banners = await db.banner.findMany({ orderBy: [{ active: "desc" }, { createdAt: "desc" }] });
  return (
    <div className="space-y-5">
      <Card>
        <h2 className="mb-4 font-serif text-xl">Add a banner or ad</h2>
        <BannerForm action={saveBanner.bind(null, null)} />
      </Card>
      {!banners.some((b) => b.active) && (
        <p className="rounded-2xl bg-white p-4 text-sm text-muted">No banner is switched on, so the homepage plays the 4 standard slides (“Silk that feels like home”, the wedding edit, new arrivals and video call). Switch on your own banners to replace them.</p>
      )}
      {banners.length === 0 ? (
        <Empty>No banners saved yet.</Empty>
      ) : (
        banners.map((b) => (
          <Card key={b.id}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative aspect-[12/5] w-full shrink-0 overflow-hidden rounded-xl bg-soft sm:w-56">
                <Image src={b.image} alt="" fill sizes="(min-width: 640px) 224px, 100vw" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-lg">{b.title}</p>
                <p className="truncate text-sm text-muted">
                  {b.kind === "AD" ? "Ready-made ad" : "Photo with text"} · opens {b.link}
                </p>
                {b.active && <span className="mt-2 inline-block rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">In the slideshow</span>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <form action={(b.active ? hideBanner : showBanner).bind(null, b.id)}>
                  <button className={`${b.active ? "btn-outline" : "btn-primary"} px-4 py-2 text-sm`}>{b.active ? "Remove from slideshow" : "Add to slideshow"}</button>
                </form>
                <form action={deleteBanner.bind(null, b.id)}>
                  <ConfirmButton message={`Delete the banner “${b.title}”?`} className="px-2 py-2 text-sm text-danger hover:underline">
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </div>
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-medium">Edit</summary>
              <div className="mt-4">
                <BannerForm banner={b} action={saveBanner.bind(null, b.id)} />
              </div>
            </details>
          </Card>
        ))
      )}
    </div>
  );
}
