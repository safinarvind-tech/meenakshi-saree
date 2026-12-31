"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { BADGE_ICONS, type BadgeIconKey } from "@/lib/badge-icons";
import { BadgeIcon } from "@/components/shop/BadgeIcon";

export type Badge = { icon: BadgeIconKey; text: string; link: string };
type State = { ok?: boolean; error?: string };
const MAX = 6;

export function BadgesEditor({ initial, defaults, action }: { initial: Badge[]; defaults: Badge[]; action: (prev: State, fd: FormData) => Promise<State> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [items, setItems] = useState<Badge[]>(initial);
  const [dirty, setDirty] = useState(false);
  const change = (next: Badge[]) => {
    setItems(next);
    setDirty(true);
  };

  return (
    <form
      action={(fd) => {
        setDirty(false);
        formAction(fd);
      }}
      className="space-y-5"
    >
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      {items.length === 0 && (
        <p className="rounded-2xl bg-mist p-4 text-sm text-muted">No badges. The box is hidden on product pages. Add one below to show it again.</p>
      )}

      <BadgeList items={items} onChange={change} idPrefix="" />
      <button type="button" onClick={() => change(defaults)} className="rounded-2xl px-4 py-2.5 text-sm text-muted underline underline-offset-4 hover:text-ink">
        Go back to the original 4
      </button>

      <div className="flex items-center gap-3 border-t border-line pt-5">
        <button className="btn-primary px-5 py-2.5 text-sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        {state.error && <span className="text-sm text-danger">{state.error}</span>}
        {state.ok && !state.error && !dirty && <span className="text-sm text-emerald-700">Saved.</span>}
        {dirty && <span className="text-sm text-muted">Not saved yet.</span>}
      </div>
    </form>
  );
}

/** The list of badges with text, icon, link, move up/down, remove and add. Used on the common page and in each product. */
export function BadgeList({ items, onChange, idPrefix }: { items: Badge[]; onChange: (next: Badge[]) => void; idPrefix: string }) {
  const edit = (i: number, patch: Partial<Badge>) => onChange(items.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const move = (i: number, by: number) => {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-4">
      <ol className="space-y-4">
        {items.map((b, i) => (
          <li key={i} className="rounded-2xl border border-line p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-full bg-mist">
                <BadgeIcon icon={b.icon} className="size-5 text-gold" />
              </span>
              <span className="flex-1 font-medium">Badge {i + 1}</span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                className="rounded-lg p-2 hover:bg-mist disabled:opacity-30"
                aria-label="Move up"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1}
                className="rounded-lg p-2 hover:bg-mist disabled:opacity-30"
                aria-label="Move down"
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="inline-flex items-center gap-1 rounded-lg p-2 text-sm text-danger hover:bg-mist"
              >
                <Trash2 className="size-4" /> Remove
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
              <div>
                <label htmlFor={`${idPrefix}text-${i}`} className="label">
                  Text
                </label>
                <input
                  id={`${idPrefix}text-${i}`}
                  value={b.text}
                  onChange={(e) => edit(i, { text: e.target.value })}
                  maxLength={60}
                  required
                  className="field"
                />
              </div>
              <div>
                <label htmlFor={`${idPrefix}icon-${i}`} className="label">
                  Icon
                </label>
                <select id={`${idPrefix}icon-${i}`} value={b.icon} onChange={(e) => edit(i, { icon: e.target.value as BadgeIconKey })} className="field">
                  {Object.entries(BADGE_ICONS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${idPrefix}link-${i}`} className="label">
                  Link (optional)
                </label>
                <input
                  id={`${idPrefix}link-${i}`}
                  value={b.link}
                  onChange={(e) => edit(i, { link: e.target.value })}
                  maxLength={300}
                  className="field"
                  placeholder="Leave empty for plain text, or e.g. /video-call"
                />
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onChange([...items, { icon: "certified", text: "", link: "" }])}
          disabled={items.length >= MAX}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-white px-4 py-2.5 text-sm transition hover:border-plum disabled:opacity-50"
        >
          <Plus className="size-4" /> Add badge
        </button>
      </div>
      {items.length >= MAX && <p className="text-sm text-muted">That&apos;s the most: {MAX} badges.</p>}
    </div>
  );
}
