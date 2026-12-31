import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";
import { BADGES_DEFAULT, getProductBadges } from "@/lib/pages";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { BadgesEditor } from "@/components/admin/BadgesEditor";
import { saveProductBadges } from "./actions";

export const metadata = { title: "Product badges" };

export default function ProductBadgesPage() {
  return (
    <>
      <PageHeader title="Product badges">The small box of promises shown on every product page, under the Add to bag button.</PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Badges />
      </Suspense>
    </>
  );
}

async function Badges() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const badges = await getProductBadges();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <BadgesEditor initial={badges} defaults={BADGES_DEFAULT} action={saveProductBadges} />
      </Card>
      <Card className="h-fit text-sm">
        <h2 className="mb-2 font-serif text-lg">Good to know</h2>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>Change the words, pick an icon, or remove a badge you no longer offer.</li>
          <li>Up to 6 badges. They show two per row.</li>
          <li>Remove them all to hide the box completely.</li>
          <li>A link is optional: use /video-call for a page on this site, or a full https:// address.</li>
          <li>Changes show on the website straight away.</li>
        </ul>
      </Card>
    </div>
  );
}
