import Image from "next/image";
import { Suspense } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { Card, Empty, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { StoryForm } from "@/components/admin/StoryForm";
import { deleteStory, moveStory, saveStory, toggleStory } from "./actions";

export const metadata = { title: "Customer stories" };

export default function StoriesPage() {
  return (
    <>
      <PageHeader title="Customer stories">
        Shown in “From our customers” on the homepage, in this order. They scroll slowly by themselves once there are 3 or more.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Stories />
      </Suspense>
    </>
  );
}

const iconBtn = "grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink disabled:cursor-default disabled:opacity-30";

async function Stories() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const stories = await db.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-4 font-serif text-xl">Add a customer story</h2>
        <StoryForm action={saveStory.bind(null, null)} />
      </Card>
      {stories.length === 0 ? (
        <Empty>No stories yet. Until you add one, the homepage invites customers to share their photos on WhatsApp.</Empty>
      ) : (
        stories.map((s, i) => (
          <Card key={s.id}>
            <div className="flex flex-wrap items-start gap-4">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-soft">
                {s.photo && <Image src={s.photo} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg italic">“{s.quote}”</p>
                <p className="mt-1 text-sm text-muted">
                  {s.name}
                  {s.detail ? ` · ${s.detail}` : ""}
                </p>
                {!s.visible && <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Hidden from website</span>}
              </div>
              <div className="flex items-center gap-1">
                <form action={moveStory.bind(null, s.id, "up")}>
                  <button className={iconBtn} disabled={i === 0} aria-label="Move up" title="Move up">
                    <ArrowUp className="size-4" />
                  </button>
                </form>
                <form action={moveStory.bind(null, s.id, "down")}>
                  <button className={iconBtn} disabled={i === stories.length - 1} aria-label="Move down" title="Move down">
                    <ArrowDown className="size-4" />
                  </button>
                </form>
                <form action={toggleStory.bind(null, s.id)}>
                  <button className="btn-outline ml-1 px-3 py-1.5 text-sm">{s.visible ? "Hide" : "Show"}</button>
                </form>
              </div>
            </div>
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-medium">Edit</summary>
              <div className="mt-4">
                <StoryForm story={s} action={saveStory.bind(null, s.id)} />
                <form action={deleteStory.bind(null, s.id)} className="mt-4 border-t border-line pt-3">
                  <ConfirmButton message={`Delete the story from ${s.name}?`} className="cursor-pointer py-1 text-sm text-danger hover:underline">
                    Delete this story
                  </ConfirmButton>
                </form>
              </div>
            </details>
          </Card>
        ))
      )}
    </div>
  );
}
