"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { StoryState } from "@/app/admin/(panel)/stories/actions";
import { compressImage } from "@/lib/compress-image";

type Story = { name: string; quote: string; detail: string; photo: string | null };

/** Add or edit a customer story. The photo is made smaller in the browser before it is uploaded. */
export function StoryForm({ story, action }: { story?: Story; action: (prev: StoryState, fd: FormData) => Promise<StoryState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const id = story ? "edit" : "new";

  useEffect(() => {
    if (!state.ok || !form.current) return;
    if (!story) form.current.reset();
    form.current.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((i) => (i.value = ""));
    setPreview(null);
  }, [state, story]);

  async function onPhoto(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return setPreview(null);
    setPreparing(true);
    const ready = await compressImage(file);
    const dt = new DataTransfer();
    dt.items.add(ready);
    input.files = dt.files;
    setPreview(URL.createObjectURL(ready));
    setPreparing(false);
  }

  const shown = preview ?? story?.photo ?? null;
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="grid gap-4 sm:grid-cols-[160px_1fr]"
    >
      <div>
        <span className="label">Photo (optional)</span>
        <label className="relative grid aspect-[4/3.6] cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-line bg-mist text-center text-xs text-muted hover:border-plum">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <span className="px-3">Tap to choose a photo</span>
          )}
          <input type="file" name="photo" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.currentTarget)} />
        </label>
        {story?.photo && !preview && (
          <label className="mt-2 flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" name="removePhoto" className="size-4 accent-plum" /> Remove photo
          </label>
        )}
      </div>
      <div className="space-y-3">
        <div>
          <label htmlFor={`${id}-quote`} className="label">
            What they said
          </label>
          <textarea
            id={`${id}-quote`}
            name="quote"
            defaultValue={story?.quote}
            required
            rows={3}
            maxLength={400}
            placeholder="The colour was exactly as you showed on the video call. Everyone at the wedding asked about it!"
            className="field"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-name`} className="label">
              Customer name
            </label>
            <input id={`${id}-name`} name="name" defaultValue={story?.name} required maxLength={60} placeholder="Priya R., Chennai" className="field" />
          </div>
          <div>
            <label htmlFor={`${id}-detail`} className="label">
              Saree · occasion (optional)
            </label>
            <input id={`${id}-detail`} name="detail" defaultValue={story?.detail} maxLength={80} placeholder="Bridal Kanjivaram · Wedding" className="field" />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-1">
          <button className="btn-primary px-5 py-2.5 text-sm" disabled={pending || preparing}>
            {preparing ? "Preparing photo…" : pending ? "Saving…" : story ? "Save changes" : "Add story"}
          </button>
          {state.error && <span className="text-sm text-danger">{state.error}</span>}
          {state.ok && !state.error && <span className="text-sm text-emerald-700">Saved.</span>}
        </div>
        <p className="text-xs text-muted">Only add real customers who agreed to be shown on the website.</p>
      </div>
    </form>
  );
}
