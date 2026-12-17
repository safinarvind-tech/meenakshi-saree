import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { SUPPORT_DEFAULTS, SUPPORT_PAGES, supportSchema, type SupportKey } from "@/lib/pages";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { SmallForm } from "@/components/admin/SmallForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { resetSupportPage, saveSupportPage } from "./actions";

export const metadata = { title: "Customer support pages" };

export default function SupportAdminPage() {
  return (
    <>
      <PageHeader title="Customer support pages">
        The pages linked under Customer support and at the bottom of the website. The address and phone on Contact us come from{" "}
        <Link href="/admin/store" className="underline">
          Store details
        </Link>
        .
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Pages />
      </Suspense>
    </>
  );
}

const HELP = [
  ["## Heading", "a heading"],
  ["- text", "a bullet point"],
  ["1. text", "a numbered point"],
  ["> text", "a highlighted note"],
  ["[Book a video call](/video-call)", "a link"],
  ["(empty line)", "a new paragraph"],
];

async function Pages() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const keys = Object.keys(SUPPORT_PAGES) as SupportKey[];
  const rows = await db.pageContent.findMany({ where: { slug: { in: keys.map((k) => `support-${k}`) } } });
  const saved = new Map(rows.map((r) => [r.slug.replace(/^support-/, ""), r]));

  return (
    <div className="space-y-4">
      {keys.map((key) => {
        const row = saved.get(key);
        const parsed = row ? supportSchema.safeParse(row.data) : null;
        const c = parsed?.success ? parsed.data : SUPPORT_DEFAULTS[key];
        const page = SUPPORT_PAGES[key];
        return (
          <Card key={key}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-serif text-2xl">{page.label}</p>
                <p className="mt-1 text-sm text-muted">
                  {page.path} · {row ? `changed ${formatDate(row.updatedAt)}` : "original text"}
                </p>
              </div>
              <Link href={page.path} target="_blank" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
                <ExternalLink className="size-4" /> See the page
              </Link>
            </div>
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-medium">Edit</summary>
              <div className="mt-4">
                <SmallForm action={saveSupportPage.bind(null, key)} submitLabel="Save page">
                  <div className="mb-4 space-y-3">
                    <label className="block">
                      <span className="label">Page title</span>
                      <input name="title" defaultValue={c.title} required maxLength={100} className="field" />
                    </label>
                    <label className="block">
                      <span className="label">Short introduction (optional)</span>
                      <textarea name="intro" defaultValue={c.intro} rows={2} maxLength={400} className="field" />
                    </label>
                    <label className="block">
                      <span className="label">Text</span>
                      <textarea name="body" defaultValue={c.body} rows={16} maxLength={20000} className="field font-mono text-sm leading-relaxed" />
                    </label>
                    <div className="rounded-xl bg-mist p-3 text-xs text-muted">
                      <p className="mb-1.5 font-medium text-ink">How to format</p>
                      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                        {HELP.map(([code, what]) => (
                          <li key={code}>
                            <code className="rounded bg-white px-1.5 py-0.5 text-ink">{code}</code> {what}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </SmallForm>
                {row && (
                  <form action={resetSupportPage.bind(null, key)} className="mt-4 border-t border-line pt-3">
                    <ConfirmButton message={`Put back the original text of “${page.label}”? Your changes will be lost.`} className="cursor-pointer py-1 text-sm text-danger hover:underline">
                      Restore original text
                    </ConfirmButton>
                  </form>
                )}
              </div>
            </details>
          </Card>
        );
      })}
    </div>
  );
}
