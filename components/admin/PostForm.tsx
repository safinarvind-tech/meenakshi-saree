"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { PostFormState } from "@/app/admin/(panel)/blog/actions";
import { compressImage } from "@/lib/compress-image";
import { BlogBody } from "@/components/BlogBody";

type Post = { title: string; slug: string; excerpt: string; body: string; seoTitle: string | null; coverImage: string | null; coverAlt: string; published: boolean };

const EXAMPLE = `Write your article here.

Leave an empty line to start a new paragraph.

## A heading looks like this

- A bullet point starts with a dash
- Like this`;

export function PostForm({ post, action }: { post?: Post; action: (prev: PostFormState, fd: FormData) => Promise<PostFormState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [body, setBody] = useState(post?.body ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [cover, setCover] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const err = (k: string) => state.errors?.[k];

  useEffect(() => {
    if (state.saved && fileInput.current) {
      fileInput.current.value = "";
      setCover(null);
    }
  }, [state]);

  async function onCover(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return setCover(null);
    setPreparing(true);
    const ready = await compressImage(file);
    const dt = new DataTransfer();
    dt.items.add(ready);
    input.files = dt.files;
    setCover(URL.createObjectURL(ready));
    setPreparing(false);
  }

  const busy = pending || preparing;
  const buttons = (
    <>
      {post?.published ? (
        <>
          <button name="intent" value="save" className="btn-primary" disabled={busy}>
            {pending ? "Saving…" : "Save changes"}
          </button>
          <button name="intent" value="draft" className="btn-outline" disabled={busy}>
            Hide from blog
          </button>
        </>
      ) : (
        <>
          <button name="intent" value="publish" className="btn-primary" disabled={busy}>
            {pending ? "Saving…" : "Publish"}
          </button>
          <button name="intent" value="draft" className="btn-outline" disabled={busy}>
            Save as draft
          </button>
        </>
      )}
    </>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(fd));
      }}
      className="space-y-6 pb-20 lg:pb-0"
    >
      <section className="space-y-4 rounded-2xl bg-white p-5 sm:p-6">
        <div>
          <label htmlFor="title" className="label">Title</label>
          <input id="title" name="title" defaultValue={post?.title} required maxLength={150} className="field text-lg" placeholder="How to care for your Kanchipuram silk saree" />
          {err("title") && <p className="mt-1.5 text-sm text-danger">{err("title")}</p>}
        </div>

        <div>
          <span className="label">Cover photo</span>
          {(cover || post?.coverImage) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover ?? post!.coverImage!} alt="" className="mb-3 aspect-video w-full max-w-md rounded-xl object-cover" />
          )}
          <input
            ref={fileInput}
            name="coverImage"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => onCover(e.currentTarget)}
            aria-label="Cover photo"
            className="block w-full cursor-pointer rounded-2xl border-2 border-dashed border-line bg-mist p-4 text-base file:mr-4 file:rounded-lg file:border-0 file:bg-plum file:px-4 file:py-2.5 file:text-white"
          />
          <p className="mt-1.5 text-sm text-muted">{preparing ? "Preparing photo…" : "A wide (landscape) photo looks best."}</p>
          {post?.coverImage && !cover && (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" name="removeCover" className="size-4 accent-plum" /> Remove the cover photo
            </label>
          )}
        </div>

        <div>
          <label htmlFor="excerpt" className="label">Short summary (shown on the blog list)</label>
          <textarea id="excerpt" name="excerpt" defaultValue={post?.excerpt} rows={2} maxLength={300} className="field" placeholder="One or two sentences about the article." />
          {err("excerpt") && <p className="mt-1.5 text-sm text-danger">{err("excerpt")}</p>}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-serif text-xl">Article</h2>
          <div className="flex rounded-xl bg-soft p-1 text-sm" role="tablist">
            {(["write", "preview"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`min-h-10 rounded-lg px-4 ${tab === t ? "bg-white shadow-sm" : "text-muted"}`}
              >
                {t === "write" ? "Write" : "Preview"}
              </button>
            ))}
          </div>
        </div>
        {/* The textarea stays in the form while previewing, so nothing is lost */}
        <textarea
          id="body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={18}
          aria-label="Article text"
          placeholder={EXAMPLE}
          className={`field leading-relaxed ${tab === "write" ? "" : "hidden"}`}
        />
        {tab === "preview" && (
          <div className="min-h-64 rounded-2xl border border-line p-5">
            {body.trim() ? <BlogBody body={body} /> : <p className="text-muted">Nothing written yet.</p>}
          </div>
        )}
        <p className="mt-2 text-sm text-muted">
          Tips: leave an empty line between paragraphs. Start a line with <b>##</b> for a heading, <b>###</b> for a smaller heading,{" "}
          <b>-</b> for a bullet point, or <b>&gt;</b> for a highlighted note. For a table, write rows like <b>| Fabric | Feel |</b> (the first
          row is the header).
        </p>
        {err("body") && <p className="mt-1.5 text-sm text-danger">{err("body")}</p>}
      </section>

      <details className="rounded-2xl bg-white p-5 sm:p-6" open={Boolean(err("slug"))}>
        <summary className="cursor-pointer font-serif text-xl">More options (optional)</summary>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="slug" className="label">Web address (made from the title if empty)</label>
            <input id="slug" name="slug" defaultValue={post?.slug} className="field" placeholder="saree-care-tips" />
            {err("slug") && <p className="mt-1.5 text-sm text-danger">{err("slug")}</p>}
          </div>
          <div>
            <label htmlFor="seoTitle" className="label">Google title (uses the title if empty)</label>
            <input id="seoTitle" name="seoTitle" defaultValue={post?.seoTitle ?? ""} className="field" />
          </div>
          <div>
            <label htmlFor="coverAlt" className="label">Cover photo description (for Google and blind readers)</label>
            <input id="coverAlt" name="coverAlt" defaultValue={post?.coverAlt ?? ""} maxLength={200} className="field" placeholder="Folded Kanchipuram silk sarees with gold zari borders" />
            {err("coverAlt") && <p className="mt-1.5 text-sm text-danger">{err("coverAlt")}</p>}
          </div>
        </div>
      </details>

      {state.error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{state.error}</p>}
      {state.saved && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">Saved.</p>}

      {/* Phones: buttons stay above the bottom tab bar; computers: normal row */}
      <div className="fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-30 flex gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 [&>button]:flex-1 lg:[&>button]:flex-none">
        {buttons}
      </div>
    </form>
  );
}
