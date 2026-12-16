import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getStorePageContent } from "@/lib/pages";
import { PageHeader, TableSkeleton } from "@/components/admin/ui";
import { OurStoreEditor } from "@/components/admin/PageEditors";
import { saveStorePage } from "../actions";

export const metadata = { title: "Our store page" };

export default function EditOurStorePage() {
  return (
    <>
      <PageHeader
        title="Our store page"
        action={
          <Link href="/our-store" target="_blank" className="btn-outline">
            <ExternalLink className="size-4" /> See the page
          </Link>
        }
      >
        <Link href="/admin/pages" className="hover:underline">
          ← All pages
        </Link>
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  await requireAdmin(["OWNER", "MANAGER"]);
  return <OurStoreEditor initial={await getStorePageContent()} action={saveStorePage} />;
}
