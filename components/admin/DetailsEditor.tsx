"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { MAX_DETAIL_ROWS, SUGGESTED_DETAIL_LABELS, type DetailRow } from "@/lib/product-details";

type Row = DetailRow & { key: number };

let nextKey = 1;
const withKeys = (rows: DetailRow[]): Row[] => rows.map((r) => ({ ...r, key: nextKey++ }));

/** Lets the owner name each detail (Fabric, Zari, Pallu…) and fill it in. Sent as detailLabel / detailValue pairs. */
export function DetailsEditor({ initial, error, noun = "product" }: { initial: DetailRow[]; error?: string; noun?: string }) {
  const [rows, setRows] = useState<Row[]>(() => withKeys(initial));

  const update = (key: number, change: Partial<DetailRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } : r)));
  const remove = (key: number) => setRows((rs) => rs.filter((r) => r.key !== key));
  const move = (i: number, by: number) =>
    setRows((rs) => {
      const next = [...rs];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });

  return (
    <div className="sm:col-span-2">
      <p className="mb-3 text-sm text-muted">
        These rows appear on the {noun} page. Change any name (for example &quot;Zari&quot; to &quot;Zari type&quot;), remove rows you don&apos;t need, or add
        your own. Rows left empty are not shown.
      </p>

      <datalist id="detail-labels">
        {SUGGESTED_DETAIL_LABELS.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>

      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.key} className="rounded-2xl border border-line p-3 sm:border-0 sm:p-0">
            <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto] sm:items-center">
              <input
                name="detailLabel"
                value={r.label}
                onChange={(e) => update(r.key, { label: e.target.value })}
                list="detail-labels"
                maxLength={40}
                aria-label={`Detail ${i + 1} name`}
                placeholder="Name, e.g. Pallu"
                className="field font-medium"
              />
              <input
                name="detailValue"
                value={r.value}
                onChange={(e) => update(r.key, { value: e.target.value })}
                maxLength={200}
                aria-label={`${r.label || `Detail ${i + 1}`} value`}
                placeholder="e.g. Rich pallu with peacock motifs"
                className="field"
              />
              <div className="flex justify-end gap-1">
                <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton label={`Remove ${r.label || "this detail"}`} onClick={() => remove(r.key)}>
                  <X className="size-4" />
                </IconButton>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {rows.length < MAX_DETAIL_ROWS && (
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, ...withKeys([{ label: "", value: "" }])])}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-plum/40 px-4 text-base text-plum hover:bg-mist"
        >
          <Plus className="size-4" /> Add a detail
        </button>
      )}
      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-xl text-muted hover:bg-mist hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}
