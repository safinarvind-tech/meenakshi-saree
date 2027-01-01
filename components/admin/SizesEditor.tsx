"use client";

import { useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import { compressImage } from "@/lib/compress-image";
import { MAX_SIZES, sizeRank, STANDARD_SIZES, type SizeOption } from "@/lib/sizes";

type Row = {
  key: string;
  label: string;
  stock: string;
  /** Price in rupees as typed; empty = the product's selling price */
  price: string;
  /** Photo already saved for this size */
  image: string | null;
  /** Preview of a newly chosen photo */
  preview: string | null;
};

let counter = 0;
const newKey = () => `s${Date.now().toString(36)}${counter++}`;
const sortRows = (rows: Row[]) => [...rows].sort((a, b) => sizeRank(a.label) - sizeRank(b.label));

/**
 * Sizes for a product (S, M, L, XL…): each with its own stock, an optional price of its own and an optional photo.
 * Sends "sizes" as JSON plus one file field per new photo ("sizeImage:<key>"); the server checks everything again.
 */
export function SizesEditor({ initial, onTotal }: { initial: SizeOption[]; onTotal: (total: number | null) => void }) {
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((z) => ({
      key: newKey(),
      label: z.label,
      stock: String(z.stock),
      price: z.price == null ? "" : String(z.price / 100),
      image: z.image,
      preview: null,
    })),
  );
  const [own, setOwn] = useState("");
  const [note, setNote] = useState("");

  const commit = (next: Row[]) => {
    setRows(next);
    onTotal(next.length ? next.reduce((n, r) => n + (Number(r.stock) || 0), 0) : null);
  };
  const has = (label: string) => rows.some((r) => r.label.toLowerCase() === label.toLowerCase());
  const add = (raw: string) => {
    const label = raw.trim().slice(0, 20);
    if (!label) return;
    if (has(label)) return setNote(`${label} is already added.`);
    if (rows.length >= MAX_SIZES) return setNote(`Up to ${MAX_SIZES} sizes.`);
    setNote("");
    commit(sortRows([...rows, { key: newKey(), label, stock: "1", price: "", image: null, preview: null }]));
  };
  const update = (key: string, change: Partial<Row>) => commit(rows.map((r) => (r.key === key ? { ...r, ...change } : r)));

  async function onPhoto(key: string, input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    const ready = await compressImage(file);
    const dt = new DataTransfer();
    dt.items.add(ready);
    input.files = dt.files;
    update(key, { preview: URL.createObjectURL(ready) });
  }

  // Names used twice (after renaming): shown in red, and the server refuses them too
  const counts = new Map<string, number>();
  rows.forEach((r) => counts.set(r.label.trim().toLowerCase(), (counts.get(r.label.trim().toLowerCase()) ?? 0) + 1));
  const dupes = new Set([...counts].filter(([, n]) => n > 1).map(([k]) => k));
  const value = rows.map((r) => ({ key: r.key, label: r.label, stock: Number(r.stock) || 0, price: r.price.trim(), image: r.image ?? "" }));
  const total = value.reduce((n, r) => n + r.stock, 0);

  return (
    <div className="space-y-4 sm:col-span-2">
      <input type="hidden" name="sizesShown" value="1" />
      <input type="hidden" name="sizes" value={JSON.stringify(value)} />
      <p className="-mt-2 text-sm text-muted">
        For kurtis, shirts and other clothes. Tap the sizes you have, then enter how many pieces of each. Tap a size&apos;s name to rename it (for example
        &quot;2 mullam&quot;). If a size costs more or less, type its price; leave the price empty to use the selling price. A photo for a size is optional:
        customers see it when they pick that size. Leave empty for products without sizes, like sarees.
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Add a size">
        {STANDARD_SIZES.filter((s) => !has(s)).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => add(s)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-plum"
          >
            <Plus className="size-3.5" /> {s}
          </button>
        ))}
        <span className="inline-flex items-center gap-1">
          <input
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(own);
                setOwn("");
              }
            }}
            maxLength={20}
            placeholder="Other, e.g. 2 mullam"
            aria-label="Other size"
            className="field w-40 py-1.5 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              add(own);
              setOwn("");
            }}
            className="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-plum"
          >
            Add
          </button>
        </span>
      </div>
      {note && (
        <p className="text-sm text-danger" role="alert">
          {note}
        </p>
      )}

      {rows.length > 0 && (
        <>
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {rows.map((r) => {
              const photo = r.preview ?? r.image;
              return (
                <li key={r.key} className="flex flex-wrap items-center gap-3 p-3">
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="sr-only">Name of this size</span>
                    <input
                      value={r.label}
                      onChange={(e) => update(r.key, { label: e.target.value.slice(0, 20) })}
                      onBlur={(e) => update(r.key, { label: e.target.value.trim().replace(/\s+/g, " ") })}
                      size={Math.max(3, r.label.length + 1)}
                      maxLength={20}
                      aria-label={`Name of size ${r.label}`}
                      title="Tap to rename, e.g. 2 mullam"
                      className={`h-11 min-w-14 rounded-xl px-3 text-center font-medium text-white outline-none focus:ring-2 focus:ring-gold ${
                        !r.label.trim() || dupes.has(r.label.trim().toLowerCase()) ? "bg-danger" : "bg-plum"
                      }`}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <span className="text-muted">Stock</span>
                    <input
                      value={r.stock}
                      onChange={(e) => update(r.key, { stock: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                      inputMode="numeric"
                      aria-label={`Stock of size ${r.label}`}
                      className={`field w-20 py-2 ${(Number(r.stock) || 0) === 0 ? "border-amber-400 bg-amber-50" : ""}`}
                    />
                    {(Number(r.stock) || 0) === 0 && <span className="text-xs font-medium text-amber-700">Sold out</span>}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <span className="text-muted">Price ₹</span>
                    <input
                      value={r.price}
                      onChange={(e) => update(r.key, { price: e.target.value.replace(/[^\d.]/g, "").slice(0, 9) })}
                      inputMode="decimal"
                      placeholder="Same"
                      aria-label={`Price of size ${r.label} in rupees (empty = selling price)`}
                      className="field w-28 py-2"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt={`Size ${r.label}`} className="h-14 w-11 rounded-lg object-cover" />
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm hover:border-plum">
                      <ImagePlus className="size-4" /> {photo ? "Change photo" : "Add photo"}
                      <input
                        type="file"
                        name={`sizeImage:${r.key}`}
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(e) => onPhoto(r.key, e.currentTarget)}
                        aria-label={`Photo for size ${r.label}`}
                        className="sr-only"
                      />
                    </label>
                    {r.image && !r.preview && (
                      <button
                        type="button"
                        onClick={() => update(r.key, { image: null })}
                        className="cursor-pointer text-sm text-muted underline hover:text-danger"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => commit(rows.filter((x) => x.key !== r.key))}
                    aria-label={`Remove size ${r.label}`}
                    className="ml-auto grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-muted">
            Total stock: <b className="text-ink">{total}</b> pieces. This becomes the product&apos;s stock.
          </p>
          {total === 0 && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200" role="alert">
              Every size has 0 pieces, so this product will show as <b>Sold out</b> in the shop. Enter how many pieces you have of each size.
            </p>
          )}
        </>
      )}
    </div>
  );
}
