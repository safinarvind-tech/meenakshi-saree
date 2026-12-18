"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import type { BulkState } from "@/app/admin/(panel)/products/actions";
import type { ProductStatus } from "@/generated/prisma/client";

const FORM_ID = "bulk-products";
const boxes = () => Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${FORM_ID}"][name="ids"]`));

/** The bar above the list: "Select all" and "Delete selected". Row tick boxes join this form through form="bulk-products". */
export function BulkDelete({ action, canDelete }: { action: (prev: BulkState, fd: FormData) => Promise<BulkState>; canDelete: boolean }) {
  const [count, setCount] = useState(0);
  const [state, formAction, pending] = useActionState(action, {});

  useEffect(() => {
    const update = () => setCount(boxes().filter((b) => b.checked && b.offsetParent !== null).length);
    document.addEventListener("change", update);
    return () => document.removeEventListener("change", update);
  }, []);

  if (!canDelete) return null;
  const all = (on: boolean) => {
    // Only the visible list (phone or desktop) is ticked, so each product is sent once
    boxes().forEach((b) => (b.checked = on && b.offsetParent !== null));
    setCount(on ? boxes().filter((b) => b.checked).length : 0);
  };

  return (
    <form
      id={FORM_ID}
      action={formAction}
      onSubmit={(e) => {
        if (!confirm(`Delete ${count} product${count === 1 ? "" : "s"}? Products that have orders are kept in the order history.`)) e.preventDefault();
        else setTimeout(() => all(false), 0);
      }}
      className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-2.5 text-sm"
    >
      <label className="flex cursor-pointer items-center gap-2">
        <input type="checkbox" aria-label="Select all" onChange={(e) => all(e.target.checked)} className="size-4 accent-plum" />
        Select all
      </label>
      <span className="text-muted">{count > 0 ? `${count} selected` : "Tick products to delete several at once"}</span>
      <button
        disabled={count === 0 || pending}
        className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-danger px-3 py-1.5 text-danger hover:bg-danger hover:text-white disabled:pointer-events-none disabled:opacity-40"
      >
        <Trash2 className="size-4" /> {pending ? "Deleting…" : "Delete selected"}
      </button>
      {state.ok && (
        <p className="w-full text-emerald-700" role="status">
          {state.ok}
        </p>
      )}
      {state.error && (
        <p className="w-full text-danger" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

/** A tick box for one row; part of the bulk delete form. */
export function RowCheck({ id, name }: { id: string; name: string }) {
  return <input type="checkbox" form={FORM_ID} name="ids" value={id} aria-label={`Select ${name}`} className="size-4 shrink-0 cursor-pointer accent-plum" />;
}

const COLORS: Record<string, string> = {
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-800",
  SOLD_OUT: "border-amber-200 bg-amber-50 text-amber-800",
  DRAFT: "border-stone-200 bg-stone-100 text-stone-700",
};

/** Active / Sold out / Hidden, saved as soon as it changes. */
export function StatusSelect({ status, action, name }: { status: ProductStatus; action: (status: string) => Promise<void>; name: string }) {
  const [value, setValue] = useState<string>(status);
  const [pending, start] = useTransition();
  return (
    <select
      value={value}
      aria-label={`Status of ${name}`}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        setValue(next);
        start(() => action(next));
      }}
      className={`cursor-pointer rounded-full border py-1 pr-7 pl-3 text-xs font-medium ${COLORS[value] ?? ""} ${pending ? "opacity-60" : ""}`}
    >
      <option value="ACTIVE">Active</option>
      <option value="SOLD_OUT">Sold out</option>
      <option value="DRAFT">Hidden</option>
    </select>
  );
}
