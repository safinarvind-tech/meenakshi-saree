"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";

export type ColourPick = { id: string; name: string; sku: string; colour: string | null; colourHex: string | null; image: string | null };

/**
 * "Same design in other colours": the chosen products are linked to this one,
 * and the shop shows them as colour swatches that switch between the products.
 */
export function ColourLinks({ products, initial }: { products: ColourPick[]; initial: string[] }) {
  const [picked, setPicked] = useState<string[]>(initial);
  const [query, setQuery] = useState("");
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => !picked.includes(p.id) && `${p.name} ${p.sku} ${p.colour ?? ""}`.toLowerCase().includes(q)).slice(0, 30);
  }, [products, picked, query]);

  return (
    <div className="sm:col-span-2">
      {picked.map((id) => (
        <input key={id} type="hidden" name="colourLinks" value={id} />
      ))}
      <p className="mb-3 text-sm text-muted">
        Add each colour as its own product (with its own photos and stock), then link them here. Customers see round colour swatches and can switch between
        them. Set each product&apos;s colour name and swatch above.
      </p>
      {picked.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {picked.map((id) => {
            const p = byId.get(id);
            return (
              <li key={id} className="flex items-center gap-2 rounded-full border border-line bg-mist py-1 pr-1 pl-2 text-sm">
                <span className="size-4 rounded-full border border-black/10" style={{ background: p?.colourHex ?? "#ddd" }} />
                {p ? `${p.name}${p.colour ? ` (${p.colour})` : ""}` : "Removed product"}
                <button
                  type="button"
                  onClick={() => setPicked((s) => s.filter((x) => x !== id))}
                  aria-label={`Unlink ${p?.name ?? "product"}`}
                  className="grid size-7 place-items-center rounded-full hover:bg-white"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          placeholder="Search the other colours by name or SKU"
          aria-label="Search products to link as other colours"
          className="field pl-9"
        />
      </div>
      {shown.length > 0 && (
        <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {shown.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  setPicked((s) => [...s, p.id]);
                  setQuery("");
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-mist"
              >
                {p.image ? (
                  <Image src={p.image} alt="" width={32} height={40} className="h-10 w-8 rounded object-cover" />
                ) : (
                  <span className="h-10 w-8 rounded bg-mist" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{p.name}</span>
                  <span className="block text-xs text-muted">
                    {p.sku}
                    {p.colour ? ` · ${p.colour}` : ""}
                  </span>
                </span>
                <span className="size-5 rounded-full border border-black/10" style={{ background: p.colourHex ?? "#ddd" }} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim() && shown.length === 0 && <p className="mt-2 text-sm text-muted">No products match.</p>}
    </div>
  );
}

export type SectionToggle = { id: string; title: string; on: boolean; visible: boolean };

/** One switch per hand-picked homepage section: on = this product shows in that section. */
export function HomeSectionToggles({ sections }: { sections: SectionToggle[] }) {
  const [on, setOn] = useState<string[]>(sections.filter((s) => s.on).map((s) => s.id));
  if (sections.length === 0) {
    return (
      <p className="text-sm text-muted sm:col-span-2">
        No hand-picked homepage sections yet. Create one in Website edit → Homepage sections (choose &quot;Products I choose&quot;), then switch products on
        here.
      </p>
    );
  }
  return (
    <div className="sm:col-span-2">
      <input type="hidden" name="homeSectionsShown" value="1" />
      {on.map((id) => (
        <input key={id} type="hidden" name="homeSections" value={id} />
      ))}
      <ul className="divide-y divide-line">
        {sections.map((s) => {
          const checked = on.includes(s.id);
          return (
            <li key={s.id} className="flex items-center justify-between gap-4 py-3">
              <span>
                {s.title}
                {!s.visible && <span className="ml-2 text-xs text-muted">(section hidden)</span>}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={`Show in ${s.title}`}
                onClick={() => setOn((cur) => (checked ? cur.filter((x) => x !== s.id) : [...cur, s.id]))}
                className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${checked ? "bg-plum" : "bg-line"}`}
              >
                <span className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
