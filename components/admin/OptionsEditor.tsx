"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { MAX_OPTIONS, USUAL_SAREE_OPTIONS, type ProductOption, type ProductOptions } from "@/lib/pricing";

type Row = { id: string; label: string; rupees: string };
type Group = "blouse" | "addOns";

const toRows = (list: ProductOption[]): Row[] => list.map((o) => ({ id: o.id, label: o.label, rupees: o.price ? String(o.price / 100) : "0" }));
const newId = () => Math.random().toString(36).slice(2, 10).toUpperCase();

/**
 * Optional choices with prices: blouse options (customer picks one) and add-ons (customer ticks any).
 * Sent as one JSON value named "options"; the server checks it again.
 */
export function OptionsEditor({ initial, showBlouse }: { initial: ProductOptions; showBlouse: boolean }) {
  const [rows, setRows] = useState<Record<Group, Row[]>>({ blouse: toRows(initial.blouse), addOns: toRows(initial.addOns) });

  const value: ProductOptions = {
    blouse: showBlouse
      ? rows.blouse.filter((r) => r.label.trim()).map((r) => ({ id: r.id, label: r.label.trim(), price: Math.round(Number(r.rupees || 0) * 100) }))
      : [],
    addOns: rows.addOns.filter((r) => r.label.trim()).map((r) => ({ id: r.id, label: r.label.trim(), price: Math.round(Number(r.rupees || 0) * 100) })),
  };
  const update = (g: Group, id: string, change: Partial<Row>) => setRows((s) => ({ ...s, [g]: s[g].map((r) => (r.id === id ? { ...r, ...change } : r)) }));
  const remove = (g: Group, id: string) => setRows((s) => ({ ...s, [g]: s[g].filter((r) => r.id !== id) }));
  const add = (g: Group) => setRows((s) => ({ ...s, [g]: [...s[g], { id: newId(), label: "", rupees: "" }] }));
  const empty = rows.blouse.length === 0 && rows.addOns.length === 0;

  const list = (g: Group, title: string, help: string, placeholder: string) => (
    <div>
      <p className="font-medium">{title}</p>
      <p className="mb-2 text-sm text-muted">{help}</p>
      <ul className="space-y-2">
        {rows[g].map((r, i) => (
          <li key={r.id} className="grid grid-cols-[1fr_110px_auto] items-center gap-2">
            <input
              value={r.label}
              onChange={(e) => update(g, r.id, { label: e.target.value })}
              maxLength={60}
              placeholder={placeholder}
              aria-label={`${title} ${i + 1} name`}
              className="field"
            />
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">₹</span>
              <input
                value={r.rupees}
                onChange={(e) => update(g, r.id, { rupees: e.target.value.replace(/[^\d.]/g, "") })}
                inputMode="decimal"
                placeholder="0"
                aria-label={`${r.label || `${title} ${i + 1}`} extra price`}
                className="field pl-7"
              />
            </div>
            <button
              type="button"
              onClick={() => remove(g, r.id)}
              aria-label={`Remove ${r.label || "this option"}`}
              className="grid size-11 place-items-center rounded-xl text-muted hover:bg-mist hover:text-danger"
            >
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      {rows[g].length < MAX_OPTIONS && (
        <button
          type="button"
          onClick={() => add(g)}
          className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-xl border border-dashed border-plum/40 px-3 text-sm text-plum hover:bg-mist"
        >
          <Plus className="size-4" /> Add {g === "blouse" ? "a blouse option" : "an add-on"}
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-5 sm:col-span-2">
      <input type="hidden" name="options" value={JSON.stringify(value)} />
      <p className="text-sm text-muted">
        Not needed for every product. Leave empty and customers simply add the product to the bag. The price you enter is added to the product price; 0 means
        included.
      </p>
      {showBlouse && empty && (
        <button
          type="button"
          onClick={() => setRows({ blouse: toRows(USUAL_SAREE_OPTIONS.blouse), addOns: toRows(USUAL_SAREE_OPTIONS.addOns) })}
          className="btn-outline px-4 py-2 text-sm"
        >
          Use our usual saree options
        </button>
      )}
      {showBlouse && list("blouse", "Blouse options", "The customer picks one. The first one is selected at the start.", "e.g. Stitched to my measurements")}
      {list("addOns", "Add-ons", "The customer can tick any of these.", "e.g. Fall & pico, Gift wrap")}
    </div>
  );
}
