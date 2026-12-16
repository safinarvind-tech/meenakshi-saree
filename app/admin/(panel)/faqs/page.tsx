import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { SmallForm } from "@/components/admin/SmallForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteFaq, moveFaq, saveFaq, toggleFaq } from "./actions";

export const metadata = { title: "FAQs" };

export default function FaqsPage() {
  return (
    <>
      <PageHeader
        title="FAQs"
        action={
          <Link href="/faq" target="_blank" className="btn-outline">
            <ExternalLink className="size-4" /> See the FAQ page
          </Link>
        }
      >
        Questions on the FAQ page, in this order. A blank line in an answer starts a new paragraph.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Faqs />
      </Suspense>
    </>
  );
}

type F = { question: string; answer: string; linkLabel: string; linkHref: string };

function Fields({ f }: { f?: F }) {
  return (
    <div className="mb-4 space-y-3">
      <label className="block">
        <span className="label">Question</span>
        <input name="question" defaultValue={f?.question} required maxLength={200} className="field" placeholder="Do you ship outside Chennai?" />
      </label>
      <label className="block">
        <span className="label">Answer</span>
        <textarea name="answer" defaultValue={f?.answer} required rows={3} maxLength={2000} className="field" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="label">Link text (optional)</span>
          <input name="linkLabel" defaultValue={f?.linkLabel} maxLength={60} className="field" placeholder="Read about delivery" />
        </label>
        <label className="block">
          <span className="label">Link (optional)</span>
          <input name="linkHref" defaultValue={f?.linkHref} maxLength={300} className="field" placeholder="/policies/shipping" />
        </label>
      </div>
    </div>
  );
}

const iconBtn = "grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink disabled:cursor-default disabled:opacity-30";

async function Faqs() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const faqs = await db.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return (
    <div className="space-y-4">
      {faqs.map((f, i) => (
        <Card key={f.id}>
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1 max-sm:basis-full">
              <p className="text-lg font-medium">{f.question}</p>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{f.answer}</p>
              {!f.visible && <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Hidden from website</span>}
            </div>
            <div className="flex items-center gap-1">
              <form action={moveFaq.bind(null, f.id, "up")}>
                <button className={iconBtn} disabled={i === 0} aria-label={`Move “${f.question}” up`} title="Move up">
                  <ArrowUp className="size-4" />
                </button>
              </form>
              <form action={moveFaq.bind(null, f.id, "down")}>
                <button className={iconBtn} disabled={i === faqs.length - 1} aria-label={`Move “${f.question}” down`} title="Move down">
                  <ArrowDown className="size-4" />
                </button>
              </form>
              <form action={toggleFaq.bind(null, f.id)}>
                <button className="btn-outline ml-1 px-3 py-1.5 text-sm">{f.visible ? "Hide" : "Show"}</button>
              </form>
            </div>
          </div>
          <details className="mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-medium">Edit</summary>
            <div className="mt-4">
              <SmallForm action={saveFaq.bind(null, f.id)} submitLabel="Save changes">
                <Fields f={f} />
              </SmallForm>
              <form action={deleteFaq.bind(null, f.id)} className="mt-4 border-t border-line pt-3">
                <ConfirmButton message={`Delete the question “${f.question}”?`} className="cursor-pointer py-1 text-sm text-danger hover:underline">
                  Delete this question
                </ConfirmButton>
              </form>
            </div>
          </details>
        </Card>
      ))}
      <Card className="border-2 border-dashed border-line bg-transparent! shadow-none!">
        <h2 className="mb-4 font-serif text-2xl">Add a question</h2>
        <SmallForm action={saveFaq.bind(null, null)} submitLabel="Add question" resetOnSuccess>
          <Fields />
        </SmallForm>
      </Card>
    </div>
  );
}
