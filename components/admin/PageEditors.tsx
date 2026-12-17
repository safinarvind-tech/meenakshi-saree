"use client";

import { startTransition, useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { PageState } from "@/app/admin/(panel)/pages/actions";
import type { StoreContent, StoryContent, StoryProfile } from "@/lib/pages";
import { compressImage } from "@/lib/compress-image";
import { NAME_FONTS, NAME_FONT_KEYS } from "@/lib/name-fonts";

type Action = (prev: PageState, fd: FormData) => Promise<PageState>;

// ───── Small building blocks ─────

function Text({ label, value, onChange, rows, max, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; max: number; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {rows ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} maxLength={max} className="field" />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} className="field" />
      )}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
      <h2 className="mb-4 font-serif text-2xl">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/** Photo with Replace / Remove. The chosen file is made smaller in the browser and kept until Save. */
function Photo({ url, file, onFile, onRemove, aspect = "aspect-3/4" }: { url: string | null; file: File | null; onFile: (f: File | null) => void; onRemove: () => void; aspect?: string }) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const shown = file ? preview : url;
  return (
    <div>
      <span className="label">Photo</span>
      <label className={`relative grid ${aspect} cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-line bg-mist text-center text-xs text-muted hover:border-plum`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shown ? <img src={shown} alt="" className="absolute inset-0 size-full object-cover object-top" /> : <span className="px-3">{busy ? "Preparing…" : "Tap to choose a photo"}</span>}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const f = e.currentTarget.files?.[0];
            if (!f) return;
            setBusy(true);
            const ready = await compressImage(f);
            setPreview(URL.createObjectURL(ready));
            onFile(ready);
            setBusy(false);
          }}
        />
      </label>
      {(shown || file) && (
        <button
          type="button"
          onClick={() => {
            onFile(null);
            setPreview(null);
            onRemove();
          }}
          className="mt-2 cursor-pointer text-xs text-danger hover:underline"
        >
          Remove photo
        </button>
      )}
    </div>
  );
}

function SaveBar({ pending, state, label = "Save page" }: { pending: boolean; state: PageState; label?: string }) {
  return (
    <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-[0_4px_24px_rgba(0,0,0,0.12)] backdrop-blur lg:bottom-4">
      <button className="btn-primary px-6" disabled={pending}>
        {pending ? "Saving…" : label}
      </button>
      {state.error && <span className="text-sm text-danger">{state.error}</span>}
      {state.ok && !state.error && !pending && <span className="text-sm text-emerald-700">Saved. The website is updated.</span>}
    </div>
  );
}

const iconBtn = "grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink disabled:cursor-default disabled:opacity-30";

function move<T>(list: T[], i: number, d: -1 | 1) {
  const next = [...list];
  [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
}

const toParas = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim());

// ───── Our Story ─────

export function OurStoryEditor({ initial, action }: { initial: StoryContent; action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [c, setC] = useState<StoryContent>(initial);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  // Keep paragraph text as typed (blank line = new paragraph)
  const [paras, setParas] = useState<Record<string, string>>(() => Object.fromEntries(initial.profiles.map((p) => [p.key, p.paragraphs.join("\n\n")])));
  const set = (patch: Partial<StoryContent>) => setC((s) => ({ ...s, ...patch }));
  const setProfile = (i: number, patch: Partial<StoryProfile>) => setC((s) => ({ ...s, profiles: s.profiles.map((p, j) => (j === i ? { ...p, ...patch } : p)) }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        const data = { ...c, profiles: c.profiles.map((p) => ({ ...p, paragraphs: toParas(paras[p.key] ?? "") })) };
        fd.set("data", JSON.stringify(data));
        for (const [key, f] of Object.entries(files)) if (f) fd.set(`photo-${key}`, f);
        startTransition(() => formAction(fd));
      }}
      className="space-y-5"
    >
      <Section title="Top of the page">
        <Text label="Small label above the heading" value={c.eyebrow} onChange={(v) => set({ eyebrow: v })} max={80} />
        <Text label="Heading" value={c.heading} onChange={(v) => set({ heading: v })} max={140} />
        <Text label="Introduction" value={c.intro} onChange={(v) => set({ intro: v })} rows={3} max={800} />
      </Section>

      <Section title="Font for the family names">
        <p className="-mt-2 text-sm text-muted">The names above each story, under the quotes and on a photo card use this font.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {NAME_FONT_KEYS.map((k) => {
            const f = NAME_FONTS[k];
            return (
              <label key={k} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${c.nameFont === k ? "border-plum bg-tint" : "border-line hover:border-plum/50"}`}>
                <input type="radio" name="nameFont" checked={c.nameFont === k} onChange={() => set({ nameFont: k })} className="mt-1.5 accent-plum" />
                <span className="min-w-0">
                  <span className={`${f.className} block truncate text-[28px] leading-tight text-silk`}>{c.profiles[1]?.name || c.profiles[0]?.name || "Velumani Kanagaraj"}</span>
                  <span className="mt-1 block text-xs text-muted">{f.label}</span>
                </span>
              </label>
            );
          })}
        </div>
      </Section>

      <Section title="Timeline">
        {c.milestones.map((m, i) => (
          <div key={i} className="grid grid-cols-[90px_1fr_auto] items-end gap-2 sm:grid-cols-[120px_1fr_auto]">
            <Text label="Year" value={m.year} onChange={(v) => set({ milestones: c.milestones.map((x, j) => (j === i ? { ...x, year: v } : x)) })} max={20} />
            <Text label="What happened" value={m.text} onChange={(v) => set({ milestones: c.milestones.map((x, j) => (j === i ? { ...x, text: v } : x)) })} max={200} />
            <button type="button" className={`${iconBtn} mb-1.5`} aria-label="Remove this year" onClick={() => set({ milestones: c.milestones.filter((_, j) => j !== i) })}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        {c.milestones.length < 6 && (
          <button type="button" className="btn-outline px-4 py-2 text-sm" onClick={() => set({ milestones: [...c.milestones, { year: "", text: "" }] })}>
            <Plus className="size-4" /> Add a year
          </button>
        )}
      </Section>

      {c.profiles.map((p, i) => (
        <Section key={p.key} title={p.name || `Family member ${i + 1}`}>
          <div className="flex justify-end gap-1 -mt-12 mb-2">
            <button type="button" className={iconBtn} disabled={i === 0} aria-label="Move up" onClick={() => set({ profiles: move(c.profiles, i, -1) })}>
              <ArrowUp className="size-4" />
            </button>
            <button type="button" className={iconBtn} disabled={i === c.profiles.length - 1} aria-label="Move down" onClick={() => set({ profiles: move(c.profiles, i, 1) })}>
              <ArrowDown className="size-4" />
            </button>
            <button
              type="button"
              className={iconBtn}
              aria-label={`Remove ${p.name}`}
              onClick={() => window.confirm(`Remove ${p.name || "this person"} from the page?`) && set({ profiles: c.profiles.filter((_, j) => j !== i) })}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
            <div>
              <Photo
                url={p.photo}
                file={files[p.key] ?? null}
                onFile={(f) => setFiles((s) => ({ ...s, [p.key]: f }))}
                onRemove={() => setProfile(i, { photo: null })}
              />
              <p className="mt-2 text-xs text-muted">No photo? The page shows their first letter on a red card.</p>
            </div>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Text label="Name" value={p.name} onChange={(v) => setProfile(i, { name: v })} max={60} />
                <Text label="Generation line (under the photo)" value={p.generation} onChange={(v) => setProfile(i, { generation: v })} max={80} />
              </div>
              <Text label="Role (small red label)" value={p.role} onChange={(v) => setProfile(i, { role: v })} max={140} />
              <Text label="Heading" value={p.headline} onChange={(v) => setProfile(i, { headline: v })} max={160} />
              <Text label="Photo description (for Google and blind readers)" value={p.photoAlt} onChange={(v) => setProfile(i, { photoAlt: v })} max={200} />
            </div>
          </div>
          <Text
            label="Story"
            value={paras[p.key] ?? ""}
            onChange={(v) => setParas((s) => ({ ...s, [p.key]: v }))}
            rows={9}
            max={12000}
            hint="Leave an empty line between paragraphs."
          />
          <Text label="Quote" value={p.quote} onChange={(v) => setProfile(i, { quote: v })} rows={2} max={400} />
        </Section>
      ))}
      {c.profiles.length < 8 && (
        <button
          type="button"
          className="btn-outline"
          onClick={() => {
            const key = `p${Date.now().toString(36)}`;
            setParas((s) => ({ ...s, [key]: "" }));
            set({ profiles: [...c.profiles, { key, generation: "", name: "", headline: "", role: "", photo: null, photoAlt: "", paragraphs: [], quote: "" }] });
          }}
        >
          <Plus className="size-4" /> Add a family member
        </button>
      )}

      <Section title="Bottom of the page">
        <Text label="Small label" value={c.ctaEyebrow} onChange={(v) => set({ ctaEyebrow: v })} max={60} />
        <Text label="Heading" value={c.ctaHeading} onChange={(v) => set({ ctaHeading: v })} max={160} />
        <Text label="Text" value={c.ctaText} onChange={(v) => set({ ctaText: v })} rows={2} max={400} />
      </Section>

      <SaveBar pending={pending} state={state} />
    </form>
  );
}

// ───── Our Store ─────

export function OurStoreEditor({ initial, action }: { initial: StoreContent; action: Action }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [c, setC] = useState<StoreContent>(initial);
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState(initial.findItems.join("\n"));
  const set = (patch: Partial<StoreContent>) => setC((s) => ({ ...s, ...patch }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("data", JSON.stringify({ ...c, findItems: items.split("\n").map((s) => s.trim()) }));
        if (file) fd.set("photo", file);
        startTransition(() => formAction(fd));
      }}
      className="space-y-5"
    >
      <Section title="Top of the page">
        <div className="grid gap-5 sm:grid-cols-[1fr_240px]">
          <div className="space-y-4">
            <Text label="Small label above the heading" value={c.eyebrow} onChange={(v) => set({ eyebrow: v })} max={80} />
            <Text label="Heading" value={c.heading} onChange={(v) => set({ heading: v })} max={120} />
            <Text label="Introduction" value={c.intro} onChange={(v) => set({ intro: v })} rows={3} max={800} />
            <Text label="Photo description (for Google and blind readers)" value={c.photoAlt} onChange={(v) => set({ photoAlt: v })} max={200} />
          </div>
          <Photo url={c.photo} file={file} onFile={setFile} onRemove={() => set({ photo: null })} aspect="aspect-[4/3.2]" />
        </div>
        <p className="text-sm text-muted">The address, phone and WhatsApp number come from Store details.</p>
      </Section>
      <Section title="What you will find">
        <Text label="Heading" value={c.findHeading} onChange={(v) => set({ findHeading: v })} max={120} />
        <Text label="List" value={items} onChange={setItems} rows={6} max={1300} hint="One item per line." />
      </Section>
      <Section title="Video call box">
        <Text label="Heading" value={c.callHeading} onChange={(v) => set({ callHeading: v })} max={120} />
        <Text label="Text" value={c.callText} onChange={(v) => set({ callText: v })} rows={2} max={400} />
      </Section>
      <SaveBar pending={pending} state={state} />
    </form>
  );
}
