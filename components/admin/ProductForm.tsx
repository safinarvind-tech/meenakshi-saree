"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { Category, Product } from "@/generated/prisma/client";
import type { ProductFormState } from "@/app/admin/(panel)/products/actions";
import { compressImage } from "@/lib/compress-image";
import { DEFAULT_DETAIL_LABELS, readDetails } from "@/lib/product-details";
import { DetailsEditor } from "./DetailsEditor";

const MAX_PHOTOS = 15;

type Props = {
  product?: Product;
  categories: Category[];
  /** Pre-selected category for a new product (from Admin → Categories → Add product). */
  defaultCategoryId?: string;
  action: (prev: ProductFormState, formData: FormData) => Promise<ProductFormState>;
};

const rupees = (paise?: number | null) => (paise == null ? "" : String(paise / 100));

export function ProductForm({ product, categories, defaultCategoryId, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [previews, setPreviews] = useState<string[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [photoNote, setPhotoNote] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const err = (k: string) => state.errors?.[k];

  // After a successful save, clear the chosen files so they aren't uploaded twice.
  useEffect(() => {
    if (state.saved && fileInput.current) {
      fileInput.current.value = "";
      setPreviews([]);
      setPhotoNote("");
    }
  }, [state]);

  async function onPhotos(input: HTMLInputElement) {
    const picked = Array.from(input.files ?? []);
    const files = picked.slice(0, MAX_PHOTOS);
    setPreparing(true);
    setPhotoNote("Preparing photos…");
    const ready = await Promise.all(files.map((f) => compressImage(f)));
    const dt = new DataTransfer();
    ready.forEach((f) => dt.items.add(f));
    input.files = dt.files;
    setPreviews(ready.map((f) => URL.createObjectURL(f)));
    const mb = ready.reduce((s, f) => s + f.size, 0) / 1e6;
    setPhotoNote(
      `${ready.length} photo${ready.length === 1 ? "" : "s"} ready (${mb.toFixed(1)} MB)` +
        (picked.length > MAX_PHOTOS ? `. Only the first ${MAX_PHOTOS} were kept; add the rest after saving.` : "."),
    );
    setPreparing(false);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
      className="grid gap-6 pb-16 lg:grid-cols-[1fr_340px] lg:pb-0"
    >
      <div className="space-y-6">
        <Section title="Basic details">
          <F label="Saree name" name="name" error={err("name")} className="sm:col-span-2">
            <input id="name" name="name" defaultValue={product?.name} required className="field" placeholder="Arakku Red Korvai Kanjivaram" />
          </F>
          <F label="Stock code (SKU), optional" name="sku" error={err("sku")} className="sm:col-span-2">
            <input id="sku" name="sku" defaultValue={product?.sku} className="field" placeholder="Leave empty to create one, e.g. SM-0016" />
          </F>
          <F label="Description" name="description" error={err("description")} className="sm:col-span-2">
            <textarea id="description" name="description" defaultValue={product?.description} rows={5} className="field" />
          </F>
        </Section>

        <Section title="Saree details">
          <DetailsEditor
            initial={product ? readDetails(product.details) : DEFAULT_DETAIL_LABELS.map((label) => ({ label, value: "" }))}
            error={err("details")}
          />
        </Section>

        <Section title="Colour, occasion and length">
          <F label="Occasion" name="occasion">
            <input id="occasion" name="occasion" defaultValue={product?.occasion ?? ""} className="field" placeholder="Bridal, Festive, Everyday" />
          </F>
          <F label="Colour name" name="colour">
            <input id="colour" name="colour" defaultValue={product?.colour ?? ""} className="field" placeholder="Arakku Red" />
          </F>
          <F label="Swatch colour" name="colourHex" error={err("colourHex")}>
            <input
              id="colourHex"
              name="colourHex"
              type="color"
              defaultValue={product?.colourHex ?? "#b3121c"}
              className="h-12 w-full cursor-pointer rounded-2xl border border-line bg-white p-1"
            />
          </F>
          <F label="Length (metres)" name="lengthMetres" error={err("lengthMetres")}>
            <input id="lengthMetres" name="lengthMetres" type="number" step="0.1" defaultValue={product?.lengthMetres ?? 6.3} className="field" />
          </F>
          <label className="flex items-center gap-2.5 text-base sm:col-span-2">
            <input type="checkbox" name="blouseIncluded" defaultChecked={product?.blouseIncluded ?? true} className="size-4 accent-plum" />
            Includes blouse piece
          </label>
        </Section>

        <Section title="Photos">
          <div className="sm:col-span-2">
            <input
              ref={fileInput}
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={(e) => onPhotos(e.currentTarget)}
              className="block w-full cursor-pointer rounded-2xl border-2 border-dashed border-line bg-mist p-6 text-base file:mr-4 file:rounded-lg file:border-0 file:bg-plum file:px-4 file:py-2.5 file:text-white"
            />
            <p className="mt-2 text-sm text-muted">
              Tap to choose photos, or drag them here. Up to {MAX_PHOTOS} at a time. The first photo becomes the main photo. Portrait photos look best.
            </p>
            {photoNote && (
              <p className="mt-1 text-sm font-medium text-plum" role="status">
                {photoNote}
              </p>
            )}
            {previews.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {previews.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt="" className="h-28 w-20 rounded-xl object-cover" />
                ))}
              </div>
            )}
          </div>
        </Section>

        <details className="rounded-2xl bg-white p-5 sm:p-6" open={Boolean(err("slug"))}>
          <summary className="cursor-pointer font-serif text-xl">More options (optional)</summary>
          <p className="mt-1 text-sm text-muted">Filled in automatically. Change only if you need to.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <F label="Web address (from the name if empty)" name="slug" error={err("slug")} className="sm:col-span-2">
              <input id="slug" name="slug" defaultValue={product?.slug} className="field" />
            </F>
          </div>
        </details>
      </div>

      <div className="order-first space-y-6 lg:order-none">
        <div className="rounded-2xl bg-white p-5 sm:p-6 lg:sticky lg:top-6">
          <div className="space-y-4">
            <F label="Status" name="status">
              <select id="status" name="status" defaultValue={product?.status ?? "ACTIVE"} className="field">
                <option value="ACTIVE">Active (visible in store)</option>
                <option value="DRAFT">Draft (hidden)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </F>
            <F label="Category" name="categoryId">
              <select id="categoryId" name="categoryId" defaultValue={product?.categoryId ?? defaultCategoryId ?? ""} className="field">
                <option value="">No category</option>
                {categories
                  .filter((m) => !m.parentId)
                  .map((m) => {
                    const subs = categories.filter((c) => c.parentId === m.id);
                    return subs.length === 0 ? (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ) : (
                      <optgroup key={m.id} label={m.name}>
                        <option value={m.id}>{m.name} (general)</option>
                        {subs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
              </select>
            </F>
            <F label="Selling price (₹)" name="price" error={err("price")}>
              <input id="price" name="price" inputMode="decimal" defaultValue={rupees(product?.price)} required className="field" />
            </F>
            <F label="Original price (₹, optional)" name="compareAtPrice" error={err("compareAtPrice")}>
              <input id="compareAtPrice" name="compareAtPrice" inputMode="decimal" defaultValue={rupees(product?.compareAtPrice)} className="field" />
            </F>
            <F label="Stock" name="stock" error={err("stock")}>
              <input id="stock" name="stock" type="number" min={0} defaultValue={product?.stock ?? 1} className="field" />
            </F>
            <BadgePicker initial={product?.badge ?? ""} />
            <label className="flex items-center gap-2.5 text-base">
              <input type="checkbox" name="featured" defaultChecked={product?.featured} className="size-4 accent-plum" /> Featured
            </label>
          </div>
          {state.error && (
            <p className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              {state.error}
            </p>
          )}
          {state.saved && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
              Saved.
            </p>
          )}
          <button className="btn-primary mt-5 hidden w-full lg:flex" disabled={pending || preparing}>
            {pending ? "Saving…" : product ? "Save changes" : "Create product"}
          </button>
        </div>
      </div>

      {/* Phones: save bar stays above the bottom tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <span className="min-w-0 flex-1 truncate text-sm" role="status">
          {pending ? (
            <span className="text-muted">Saving…</span>
          ) : state.error ? (
            <span className="text-danger">{state.error}</span>
          ) : state.saved ? (
            <span className="text-emerald-700">Saved.</span>
          ) : (
            <span className="text-muted">{product ? product.name : "New saree"}</span>
          )}
        </span>
        <button className="btn-primary shrink-0 px-6 py-2.5" disabled={pending || preparing}>
          {pending ? "Saving…" : product ? "Save" : "Create"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6">
      <h2 className="mb-4 font-serif text-xl">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/** Ready-made labels shown on the product photo in the shop. */
const BADGES = ["New", "Bestseller", "Trending", "Limited Edition", "Bridal", "Festive Pick", "Few Left"];

/** One-tap badge buttons, plus a box for the shop's own word. Sends a single "badge" value. */
function BadgePicker({ initial }: { initial: string }) {
  const [badge, setBadge] = useState(initial);
  const [own, setOwn] = useState(BADGES.includes(initial) ? "" : initial);
  const pick = (b: string) => {
    setBadge(b);
    setOwn("");
  };
  const chip = (on: boolean) =>
    `cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-plum bg-plum text-white" : "border-line bg-white hover:border-plum"}`;
  return (
    <div>
      <p className="label">Badge on the photo (optional)</p>
      <input type="hidden" name="badge" value={badge} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Badge">
        <button type="button" className={chip(!badge)} aria-pressed={!badge} onClick={() => pick("")}>
          None
        </button>
        {BADGES.map((b) => (
          <button key={b} type="button" className={chip(!own && badge === b)} aria-pressed={!own && badge === b} onClick={() => pick(b)}>
            {b}
          </button>
        ))}
      </div>
      <label htmlFor="badge-own" className="mt-3 block text-sm text-muted">
        Or type your own
      </label>
      <input
        id="badge-own"
        value={own}
        onChange={(e) => {
          setOwn(e.target.value);
          setBadge(e.target.value.trim());
        }}
        maxLength={24}
        placeholder="e.g. Diwali Special"
        className="field mt-1"
      />
    </div>
  );
}

function F({ label, name, error, className = "", children }: { label: string; name: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {error && <p className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}
