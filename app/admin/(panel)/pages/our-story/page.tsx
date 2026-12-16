import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getStoryContent } from "@/lib/pages";
import { PageHeader, TableSkeleton } from "@/components/admin/ui";
import { OurStoryEditor } from "@/components/admin/PageEditors";
import { saveStoryPage } from "../actions";

export const metadata = { title: "Our story page" };

export default function EditOurStoryPage() {
  return (
    <>
      <PageHeader
        title="Our story page"
        action={
          <Link href="/our-story" target="_blank" className="btn-outline">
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
  return <OurStoryEditor initial={await getStoryContent()} action={saveStoryPage} />;
}
