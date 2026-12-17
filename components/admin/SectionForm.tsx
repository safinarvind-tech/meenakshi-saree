"use client";

import Image from "next/image";
import { useActionState, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { SectionState } from "@/app/admin/(panel)/sections/actions";

export type PickProduct = { id: string; name: string; sku: string; price: number; image: string | null; status: string };
export type PickCategory = { id: string; name: string; children: { id: string; name: string }[] };
export type SectionValues = {
  eyebrow: string;
  title: string;
  description: string;
  source: string;
  categoryId: string | null;
  maxPrice: number | null; // paise
  productIds: string[];
  limit: number;
};

const SOURCES = [
  { key: "PRODUCTS", label: "Products I choose", text: "Tick the exact sarees to show." },
  { key: "CATEGORY", label: "A category", text: "The newest products in a category." },
  { key: "PRICE", label: "Up to a price", text: "e.g. everything under ₹5,000." },
];

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;

export function SectionForm({
  action,
  initial,
  products,
  categories,
  submitLabel,
}: {
  action: (prev: SectionState, fd: FormData) => Promise<SectionState>;
  initial?: SectionValues;
  products: PickProduct[];
  categories: PickCategory[];
  submitLabel: string;
}) {
  const [source, setSource] = useState(initial?.source ?? "PRODUCTS");
  const [picked, setPicked] = useState<string[]>(initial?.productIds ?? []);
  const [query, setQuery] = useState("");
  const [formKey, setFormKey] = useState(0);

  const [state, formAction, pending] = useActionState(async (prev: SectionState, fd: FormData) => {
    const result = await action(prev, fd);
    // A new section: clear the form after it is created
    if (result.ok && !initial) {
      setPicked([]);
      setSource("PRODUCTS");
      setQuery("");
      setFormKey((k) => k + 1);
    }
    return result;
  }, {});

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) : products;
  }, [products, query]);
  const toggle = (id: string) => setPicked((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 24 ? s : [...s, id]));

  return (
    <form action={formAction} key={formKey} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Small label above the heading (optional)</span>
          <input name="eyebrow" defaultValue={initial?.eyebrow} maxLength={60} placeholder="Handpicked for you" className="field" />
        </label>
        <label className="block">
          <span className="label">Heading</span>
          <input name="title" defaultValue={initial?.title} required maxLength={100} placeholder="Bridal Collection" className="field" />
        </label>
      </div>
      <label className="block">
        <span className="label">Short text (optional)</span>
        <textarea name="description" defaultValue={initial?.description} rows={2} maxLength={300} placeholder="Kanchipuram silks chosen for the muhurtham." className="field" />
      </label>

      <fieldset>
        <legend className="label">What to show</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {SOURCES.map((s) => (
            <label
              key={s.key}
              className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${source === s.key ? "border-plum bg-tint" : "border-line hover:border-plum/50"}`}
            >
              <input type="radio" name="source" value={s.key} checked={source === s.key} onChange={() => setSource(s.key)} className="mt-1 accent-plum" />
              <span>
                <span className="block text-sm font-medium">{s.label}</span>
                <span className="block text-xs text-muted">{s.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {source === "CATEGORY" && (
        <label className="block">
          <span className="label">Category</span>
          <select name="categoryId" defaultValue={initial?.categoryId ?? ""} required className="field">
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <optgroup key={c.id} label={c.name}>
                <option value={c.id}>All {c.name}</option>
                {c.children.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      {source === "PRICE" && (
        <label className="block sm:w-64">
          <span className="label">Highest price (₹)</span>
          <input name="maxPrice" inputMode="numeric" required defaultValue={initial?.maxPrice ? initial.maxPrice / 100 : ""} placeholder="5000" className="field" />
        </label>
      )}

      {source === "PRODUCTS" && (
        <div>
          <span className="label">
            Products ({picked.length} chosen{picked.length >= 24 ? ", the most" : ""})
          </span>
          {picked.map((id) => (
            <input key={id} type="hidden" name="productIds" value={id} />
          ))}
          {picked.length > 0 && (
            <ol className="mb-3 flex flex-wrap gap-2">
              {picked.map((id, i) => (
                <li key={id} className="flex items-center gap-1.5 rounded-full bg-tint py-1 pr-1 pl-3 text-sm text-plum">
                  {i + 1}. {byId.get(id)?.name ?? "Removed product"}
                  <button type="button" onClick={() => toggle(id)} className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-white" aria-label={`Remove ${byId.get(id)?.name ?? "product"}`}>
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="rounded-xl border border-line">
            <div className="relative border-b border-line">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="search"
                placeholder="Search products"
                aria-label="Search products"
                className="w-full rounded-t-xl py-2.5 pr-3 pl-9 text-sm outline-none"
              />
            </div>
            <ul className="max-h-72 divide-y divide-line overflow-y-auto">
              {shown.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-mist/60">
                    <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} className="size-4 accent-plum" />
                    {p.image ? (
                      <Image src={p.image} alt="" width={36} height={45} className="h-[45px] w-9 shrink-0 rounded object-cover" />
                    ) : (
                      <span className="h-[45px] w-9 shrink-0 rounded bg-mist" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{p.name}</span>
                      <span className="block text-xs text-muted">
                        {p.sku} · {rupees(p.price)}
                        {p.status !== "ACTIVE" && " · not on the website"}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
              {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">No products match.</li>}
            </ul>
          </div>
          <p className="mt-1.5 text-xs text-muted">They show in the order you tick them. Drafts and archived products are skipped on the website.</p>
        </div>
      )}

      <label className="block sm:w-64">
        <span className="label">How many to show</span>
        <select name="limit" defaultValue={String(initial?.limit ?? 8)} className="field">
          <option value="4">4 (one row)</option>
          <option value="8">8 (two rows)</option>
          <option value="12">12 (three rows)</option>
        </select>
      </label>

      <div className="flex items-center gap-3">
        <button className="btn-primary px-5 py-2.5 text-sm" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {!pending && state.error && <span className="text-sm text-danger">{state.error}</span>}
        {!pending && state.ok && !state.error && <span className="text-sm text-emerald-700">Saved. The homepage is updated.</span>}
      </div>
    </form>
  );
}
