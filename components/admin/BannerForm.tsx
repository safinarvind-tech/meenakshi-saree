"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { BannerState } from "@/app/admin/(panel)/banners/actions";

type Banner = {
  kind: "PHOTO" | "AD";
  title: string;
  subtitle: string | null;
  buttonText: string | null;
  link: string;
  phoneImage: string | null;
};

export function BannerForm({ banner, action }: { banner?: Banner; action: (prev: BannerState, fd: FormData) => Promise<BannerState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [kind, setKind] = useState(banner?.kind ?? "PHOTO");
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.ok || !form.current) return;
    if (!banner) form.current.reset();
    else form.current.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((i) => (i.value = ""));
  }, [state, banner]);

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="space-y-4"
    >
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="label">Banner type</legend>
        {(
          [
            ["PHOTO", "Photo with text", "The title and button appear on top of your photo."],
            ["AD", "Ready-made ad", "Your poster is shown whole, with no text added."],
          ] as const
        ).map(([value, label, help]) => (
          <label key={value} className={`flex cursor-pointer gap-3 rounded-2xl border p-3.5 ${kind === value ? "border-plum bg-mist" : "border-line"}`}>
            <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="mt-1 accent-plum" />
            <span>
              <span className="block text-base font-medium">{label}</span>
              <span className="block text-sm text-muted">{help}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="label">{kind === "AD" ? "Ad name (read by Google and screen readers)" : "Title"}</span>
          <input name="title" required maxLength={80} defaultValue={banner?.title} className="field" placeholder="Diwali Collection" />
        </label>
        {/* Hidden, not removed, so switching type does not lose the text */}
        <label className={`block sm:col-span-2 ${kind === "AD" ? "hidden" : ""}`}>
          <span className="label">Small text (optional)</span>
          <input name="subtitle" maxLength={200} defaultValue={banner?.subtitle ?? ""} className="field" placeholder="New Kanchipuram silks, up to 20% off" />
        </label>
        <label className={`block ${kind === "AD" ? "hidden" : ""}`}>
          <span className="label">Button text (optional)</span>
          <input name="buttonText" maxLength={30} defaultValue={banner?.buttonText ?? ""} className="field" placeholder="Shop now" />
        </label>
        <label className="block">
          <span className="label">Page to open on click</span>
          <input name="link" defaultValue={banner?.link ?? "/shop"} className="field" placeholder="/shop?category=bridal" />
        </label>
        <label className="block">
          <span className="label">{banner ? "Replace photo" : "Banner photo"}</span>
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required={!banner} className="field py-2 text-sm" />
          <span className="mt-1 block text-xs text-muted">Wide photo, best at 1800 × 750. Up to 10 MB.</span>
        </label>
        <label className="block">
          <span className="label">{banner?.phoneImage ? "Replace phone photo" : "Phone photo (optional)"}</span>
          <input name="phoneImage" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="field py-2 text-sm" />
          <span className="mt-1 block text-xs text-muted">
            Tall photo, best at 1080 × 1350. Used on phones. Recommended for posters with words on them: without it, phones show the wide poster small.
          </span>
        </label>
      </div>
      {banner?.phoneImage && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="removePhone" className="size-4 accent-plum" /> Remove the phone photo
        </label>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary px-5 py-2.5 text-sm" disabled={pending}>
          {pending ? "Saving…" : banner ? "Save changes" : "Add banner"}
        </button>
        {state.error && (
          <span role="alert" className="text-sm text-danger">
            {state.error}
          </span>
        )}
        {state.ok && !pending && (
          <span role="status" className="text-sm text-emerald-700">
            {banner ? "Saved." : "Added. Press “Show on homepage” below to use it."}
          </span>
        )}
      </div>
    </form>
  );
}
