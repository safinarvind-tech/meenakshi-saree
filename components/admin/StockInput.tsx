"use client";

import { useActionState, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { StockState } from "@/app/admin/(panel)/products/actions";

/** Number of pieces in stock, with − / + and Save. */
export function StockInput({
  stock,
  action,
  name,
  disabled,
}: {
  stock: number;
  action: (prev: StockState, fd: FormData) => Promise<StockState>;
  name: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(stock);
  const [state, formAction, pending] = useActionState(action, {});
  const changed = value !== stock;
  const btn = "grid size-9 place-items-center rounded-lg border border-line hover:bg-mist disabled:opacity-30";
  return (
    <form action={formAction} className="flex items-center gap-1.5">
      <button
        type="button"
        className={btn}
        onClick={() => setValue((v) => Math.max(0, v - 1))}
        disabled={disabled || value <= 0}
        aria-label={`One less ${name}`}
      >
        <Minus className="size-4" />
      </button>
      <input
        name="stock"
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
        disabled={disabled}
        aria-label={`Stock of ${name}`}
        className={`h-9 w-16 rounded-lg border px-2 text-center tabular-nums ${value <= 1 ? "border-danger/40 text-danger" : "border-line"}`}
      />
      <button type="button" className={btn} onClick={() => setValue((v) => v + 1)} disabled={disabled} aria-label={`One more ${name}`}>
        <Plus className="size-4" />
      </button>
      {changed && (
        <button className="ml-1 rounded-lg bg-plum px-3 py-2 text-xs text-white" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      )}
      {!changed && state.ok && <span className="ml-1 text-xs text-emerald-700">Saved</span>}
      {state.error && <span className="ml-1 text-xs text-danger">{state.error}</span>}
    </form>
  );
}
