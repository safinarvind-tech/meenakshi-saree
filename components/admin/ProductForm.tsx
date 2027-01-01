"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, X } from "lucide-react";
import type { Category, Product } from "@/generated/prisma/client";
import { suggestSku, type ProductFormState } from "@/app/admin/(panel)/products/actions";
import { compressImage } from "@/lib/compress-image";
import { readDetails } from "@/lib/product-details";
import { productType } from "@/lib/product-types";
import { readOptions } from "@/lib/pricing";
import { DetailsEditor } from "./DetailsEditor";
import { OptionsEditor } from "./OptionsEditor";
import { ColourLinks, HomeSectionToggles, type ColourPick, type SectionToggle } from "./ProductExtras";
import { SizesEditor } from "./SizesEditor";
import type { SizeOption } from "@/lib/sizes";
import type { ProductBadge } from "@/lib/pages";
import { BadgeList } from "./BadgesEditor";
import { BadgeIcon } from "@/components/shop/BadgeIcon";

const MAX_PHOTOS = 15;

type Props = {
  product?: Product;
  categories: Category[];
  /** Pre-selected category for a new product (from Admin → Categories → Add product). */
  defaultCategoryId?: string;
  action: (prev: ProductFormState, formData: FormData) => Promise<ProductFormState>;
  /** Other products that can be linked as the same design in another colour. */
  colourProducts: ColourPick[];
  colourLinked: string[];
  /** Hand-picked homepage sections, with whether this product is in each. */
  sections: SectionToggle[];
  /** Sizes saved on this product (empty for a new product or one without sizes). */
  sizes: SizeOption[];
  /** The common badges (Admin → Product badges), used unless this product has its own. */
  commonBadges: ProductBadge[];
};

const rupees = (paise?: number | null) => (paise == null ? "" : String(paise / 100));

export function ProductForm({ product, categories, defaultCategoryId, action, colourProducts, colourLinked, sections, sizes, commonBadges }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  // Photos chosen so far: each pick adds to the list (phones often let you pick only one photo at a time)
  const [chosen, setChosen] = useState<{ file: File; url: string }[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [photoNote, setPhotoNote] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const err = (k: string) => state.errors?.[k];

  // Product type = main category (Sarees, Kurtis…). Only that type's categories are offered: no crossover.
  const mains = categories.filter((c) => !c.parentId);
  const startCategory = categories.find((c) => c.id === (product?.categoryId ?? defaultCategoryId));
  const [mainId, setMainId] = useState(startCategory ? (startCategory.parentId ?? startCategory.id) : "");
  const [categoryId, setCategoryId] = useState(startCategory?.id ?? "");
  const main = mains.find((m) => m.id === mainId);
  const subs = categories.filter((c) => c.parentId === mainId);
  const type = productType(main?.slug);

  // Stock code: a new product gets a unique one by itself as soon as a category is chosen.
  const [sku, setSku] = useState(product?.sku ?? "");
  const [skuAuto, setSkuAuto] = useState(!product); // true while the code is the one made for you
  const [skuBusy, setSkuBusy] = useState(false);
  const makeSku = async (forCategory: string) => {
    setSkuBusy(true);
    try {
      setSku(await suggestSku(forCategory));
      setSkuAuto(true);
    } catch {
      // Leave the box as it is; an empty code still gets one when saving.
    } finally {
      setSkuBusy(false);
    }
  };
  // New product: a new category gives a new code, unless you typed your own
  const pickCategory = (id: string) => {
    setCategoryId(id);
    if (!product && skuAuto) void makeSku(id);
  };
  // Opened from a category's "Add product": make its code straight away
  useEffect(() => {
    if (product || !startCategory) return;
    let live = true;
    suggestSku(startCategory.id)
      .then((code) => live && setSku((now) => now || code))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [product, startCategory]);

  // Badges box: the common badges, this product's own, or hidden
  const savedBadges = Array.isArray(product?.trustBadges) ? (product.trustBadges as ProductBadge[]) : null;
  const [badgeMode, setBadgeMode] = useState<"common" | "own" | "hidden">(savedBadges == null ? "common" : savedBadges.length ? "own" : "hidden");
  const [ownBadges, setOwnBadges] = useState<ProductBadge[]>(savedBadges?.length ? savedBadges : commonBadges);

  const [swatch, setSwatch] = useState(product?.colourHex ?? "");
  // With sizes, the stock is the total of the size stocks
  const [sizeTotal, setSizeTotal] = useState<number | null>(sizes.length ? sizes.reduce((n, z) => n + z.stock, 0) : null);

  // After a successful save, clear the chosen files so they aren't uploaded twice.
  useEffect(() => {
    if (state.saved && fileInput.current) {
      fileInput.current.value = "";
      setChosen([]);
      setPhotoNote("");
    }
  }, [state]);

  /** Put the chosen photos into the file input, in order, so they are sent with the form. */
  function applyPhotos(list: { file: File; url: string }[], note?: string) {
    const dt = new DataTransfer();
    list.forEach((p) => dt.items.add(p.file));
    if (fileInput.current) fileInput.current.files = dt.files;
    setChosen(list);
    const mb = list.reduce((s, p) => s + p.file.size, 0) / 1e6;
    setPhotoNote(list.length ? `${list.length} photo${list.length === 1 ? "" : "s"} ready (${mb.toFixed(1)} MB)${note ?? "."}` : "");
  }

  async function onPhotos(input: HTMLInputElement) {
    const picked = Array.from(input.files ?? []);
    if (!picked.length) return applyPhotos(chosen); // picker closed without choosing: keep what was there
    setPreparing(true);
    setPhotoNote("Preparing photos…");
    const ready = await Promise.all(picked.map((f) => compressImage(f)));
    // Add to the photos already chosen, skipping the same photo picked twice
    const have = new Set(chosen.map((p) => `${p.file.name}:${p.file.size}`));
    const added = ready.filter((f) => !have.has(`${f.name}:${f.size}`)).map((file) => ({ file, url: URL.createObjectURL(file) }));
    const all = [...chosen, ...added];
    const kept = all.slice(0, MAX_PHOTOS);
    all.slice(MAX_PHOTOS).forEach((p) => URL.revokeObjectURL(p.url));
    applyPhotos(kept, all.length > MAX_PHOTOS ? `. Up to ${MAX_PHOTOS} at a time; add the rest after saving.` : ". Tap Add photos again to add more.");
    setPreparing(false);
  }

  const removePhoto = (i: number) => {
    URL.revokeObjectURL(chosen[i].url);
    applyPhotos(chosen.filter((_, j) => j !== i));
  };
  const makeMain = (i: number) => applyPhotos([chosen[i], ...chosen.filter((_, j) => j !== i)]);

  const chooseMain = (id: string) => {
    setMainId(id);
    pickCategory(id); // "General" until a sub-category is picked
  };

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
        {/* 1. Photos */}
        <Section title={product ? "Add more photos" : "Photos"} step={1}>
          <div className="sm:col-span-2">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!fileInput.current || !e.dataTransfer.files.length) return;
                fileInput.current.files = e.dataTransfer.files;
                onPhotos(fileInput.current);
              }}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-mist p-6 text-center hover:border-plum"
            >
              <span className="inline-flex items-center gap-2 rounded-lg bg-plum px-4 py-2.5 font-medium text-white">
                <ImagePlus className="size-5" /> {chosen.length ? "Add more photos" : "Add photos"}
              </span>
              <span className="text-sm text-muted">Choose one or many at a time, or drag them here</span>
              <input
                ref={fileInput}
                name="images"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={(e) => onPhotos(e.currentTarget)}
                aria-label="Add photos"
                className="sr-only"
              />
            </label>
            <p className="mt-2 text-sm text-muted">
              Up to {MAX_PHOTOS} photos at a time. {product ? "New photos are added after the existing ones." : "The first photo is the main photo."} Portrait
              photos look best.
            </p>
            {photoNote && (
              <p className="mt-1 text-sm font-medium text-plum" role="status">
                {photoNote}
              </p>
            )}
            {chosen.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3">
                {chosen.map((p, i) => (
                  <li key={p.url} className="relative w-24">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={`Photo ${i + 1}`} className="h-32 w-24 rounded-xl object-cover" />
                    {i === 0 && !product && <span className="absolute top-1.5 left-1.5 rounded-full bg-plum px-2 py-0.5 text-xs text-white">Main</span>}
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      aria-label={`Remove photo ${i + 1}`}
                      className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full bg-white/95 text-ink shadow hover:text-danger"
                    >
                      <X className="size-4" />
                    </button>
                    {i > 0 && !product && (
                      <button type="button" onClick={() => makeMain(i)} className="mt-1 w-full cursor-pointer text-xs text-plum underline hover:text-ink">
                        Make main
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Section>

        {/* 2. Basic details */}
        <Section title="Basic details" step={2}>
          <F label="Product name" name="name" error={err("name")} className="sm:col-span-2">
            <input id="name" name="name" defaultValue={product?.name} required className="field" placeholder="Arakku Red Korvai Kanjivaram" />
          </F>
          <F label="Stock code (SKU)" name="sku" error={err("sku")} className="sm:col-span-2">
            <div className="flex gap-2">
              <input
                id="sku"
                name="sku"
                value={sku}
                onChange={(e) => {
                  setSku(e.target.value.toUpperCase());
                  setSkuAuto(false);
                }}
                className="field flex-1 font-mono"
                placeholder={skuBusy ? "Making a code…" : "Made for you when you choose a category"}
              />
              <button
                type="button"
                onClick={() => makeSku(categoryId)}
                disabled={skuBusy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border border-line bg-white px-4 text-sm transition hover:border-plum disabled:opacity-50"
              >
                <RefreshCw size={15} className={skuBusy ? "animate-spin" : undefined} aria-hidden />
                New code
              </button>
            </div>
            {!product && skuAuto && <input type="hidden" name="skuAuto" value="1" />}
            <p className="mt-1.5 text-sm text-muted">
              {product
                ? "Each product has its own code. Press New code to replace it, or type your own."
                : "Made automatically and never repeated. You can type your own instead."}
            </p>
          </F>
          <F label="Description" name="description" error={err("description")} className="sm:col-span-2">
            <textarea id="description" name="description" defaultValue={product?.description} rows={5} className="field" />
          </F>
        </Section>

        {/* 3. Type and category */}
        <Section title="What are you adding?" step={3}>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product type">
              {mains.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mainId === m.id}
                  onClick={() => chooseMain(m.id)}
                  className={`cursor-pointer rounded-xl border px-4 py-2.5 text-base transition-colors ${
                    mainId === m.id ? "border-plum bg-plum text-white" : "border-line bg-white hover:border-plum"
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
            {!mainId && <p className="mt-2 text-sm text-muted">Choose one. The rest of the form fills in to suit it.</p>}
          </div>
          <input type="hidden" name="categoryId" value={categoryId} />
          {main && subs.length > 0 && (
            <F label={`${main.name} category`} name="subCategory" className="sm:col-span-2">
              <select id="subCategory" value={categoryId} onChange={(e) => pickCategory(e.target.value)} className="field">
                <option value={main.id}>General {main.name.toLowerCase()}</option>
                {subs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-sm text-muted">Only {main.name.toLowerCase()} categories are shown here.</p>
            </F>
          )}
        </Section>

        {/* 4. Details for this type, all optional */}
        {mainId ? (
          <Section title={`${type.noun} details`} step={4}>
            <p className="-mt-2 text-sm text-muted sm:col-span-2">Everything here is optional. Leave out anything you don&apos;t know.</p>
            <div className="border-b border-line pb-4 sm:col-span-2">
              <DetailsEditor
                // A new product starts with the rows that suit its type
                key={product ? "saved" : mainId}
                noun={type.noun.toLowerCase()}
                initial={product ? readDetails(product.details) : type.rows.map((label) => ({ label, value: "" }))}
                error={err("details")}
              />
            </div>
            <F label="Occasion" name="occasion">
              <input id="occasion" name="occasion" defaultValue={product?.occasion ?? ""} className="field" placeholder="Bridal, Festive, Everyday" />
            </F>
            <F label="Colour name" name="colour">
              <input id="colour" name="colour" defaultValue={product?.colour ?? ""} className="field" placeholder="Arakku Red" />
            </F>
            <div>
              <label htmlFor="swatch" className="label">
                Swatch colour
              </label>
              <input type="hidden" name="colourHex" value={swatch} />
              <div className="flex items-center gap-3">
                <input
                  id="swatch"
                  type="color"
                  value={swatch || "#b3121c"}
                  onChange={(e) => setSwatch(e.target.value)}
                  disabled={!swatch}
                  className="h-12 min-w-0 flex-1 cursor-pointer rounded-2xl border border-line bg-white p-1 disabled:cursor-default disabled:opacity-30"
                />
                <label className="flex shrink-0 items-center gap-2 text-sm">
                  <input type="checkbox" checked={!swatch} onChange={(e) => setSwatch(e.target.checked ? "" : "#b3121c")} className="size-4 accent-plum" />
                  None
                </label>
              </div>
              {err("colourHex") && <p className="mt-1.5 text-sm text-danger">{err("colourHex")}</p>}
            </div>
            {type.saree ? (
              <F label="Length (metres)" name="lengthMetres" error={err("lengthMetres")}>
                <input
                  id="lengthMetres"
                  name="lengthMetres"
                  inputMode="decimal"
                  defaultValue={product?.lengthMetres ?? (product ? "" : "6.3")}
                  className="field"
                  placeholder="6.3"
                />
              </F>
            ) : (
              <span className="max-sm:hidden" />
            )}
            {type.saree && (
              <label className="flex items-center gap-2.5 text-base sm:col-span-2">
                <input type="checkbox" name="blouseIncluded" defaultChecked={product?.blouseIncluded ?? true} className="size-4 accent-plum" />
                Includes blouse piece
              </label>
            )}
          </Section>
        ) : (
          <input type="hidden" name="detailsSkipped" value="1" />
        )}

        {/* 5. Choices with prices */}
        {mainId && (
          <Section title="Options and prices (optional)" step={5}>
            <OptionsEditor key={type.saree ? "saree" : "other"} initial={readOptions(product?.options)} showBlouse={type.saree} />
          </Section>
        )}

        {/* 6. Sizes */}
        {mainId && (
          <Section title="Sizes (optional)" step={6}>
            {/* Starts afresh whenever the saved sizes change, e.g. after saving, so photos are not sent twice */}
            <SizesEditor key={JSON.stringify(sizes)} initial={sizes} onTotal={setSizeTotal} />
          </Section>
        )}

        {/* 7. Colours */}
        <Section title="Other colours of this design (optional)" step={mainId ? 7 : 4}>
          <ColourLinks products={colourProducts} initial={colourLinked} />
        </Section>

        {/* 8. Homepage */}
        <Section title="Show on the homepage" step={mainId ? 8 : 5}>
          <HomeSectionToggles sections={sections} />
        </Section>

        {/* 9. Badges */}
        <Section title="Badges on this product page" step={mainId ? 9 : 6}>
          <div className="space-y-4 sm:col-span-2">
            <input type="hidden" name="badgeMode" value={badgeMode} />
            <input type="hidden" name="badges" value={JSON.stringify(ownBadges)} />
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["common", "Common badges", "The same as every product"],
                  ["own", "Own badges", "Only for this product"],
                  ["hidden", "Hide badges", "No badges box"],
                ] as const
              ).map(([value, title, text]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-2xl border p-4 ${badgeMode === value ? "border-plum bg-plum/5 ring-1 ring-plum" : "border-line bg-white"}`}
                >
                  <input
                    type="radio"
                    name="badgeModePick"
                    value={value}
                    checked={badgeMode === value}
                    onChange={() => setBadgeMode(value)}
                    className="sr-only"
                  />
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </label>
              ))}
            </div>
            {badgeMode === "common" &&
              (commonBadges.length ? (
                <ul className="grid gap-2 rounded-2xl bg-mist p-4 text-sm sm:grid-cols-2">
                  {commonBadges.map((b, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <BadgeIcon icon={b.icon} className="size-4 shrink-0 text-gold" /> {b.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-mist p-4 text-sm text-muted">The common badges are switched off, so no box shows.</p>
              ))}
            {badgeMode === "common" && (
              <p className="text-sm text-muted">
                Change these for every product in{" "}
                <a href="/admin/product-badges" className="underline underline-offset-4">
                  Website edit → Product badges
                </a>
                .
              </p>
            )}
            {badgeMode === "own" && (
              <>
                <p className="text-sm text-muted">Started from the common badges. Change, remove or add, just for this product.</p>
                <BadgeList items={ownBadges} onChange={setOwnBadges} idPrefix="pb-" />
              </>
            )}
            {badgeMode === "hidden" && <p className="rounded-2xl bg-mist p-4 text-sm text-muted">No badges box on this product&apos;s page.</p>}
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

      <div className="order-first space-y-6 lg:order-0">
        <div className="rounded-2xl bg-white p-5 sm:p-6 lg:sticky lg:top-6">
          <div className="space-y-4">
            <F label="Status" name="status">
              <select id="status" name="status" defaultValue={product?.status ?? "ACTIVE"} className="field">
                <option value="ACTIVE">Active (on the website)</option>
                <option value="SOLD_OUT">Sold out (shows &quot;Sold out&quot;)</option>
                <option value="DRAFT">Hidden (not on the website)</option>
                {product?.status === "ARCHIVED" && <option value="ARCHIVED">Deleted</option>}
              </select>
            </F>
            <F label="Selling price (₹)" name="price" error={err("price")}>
              <input id="price" name="price" inputMode="decimal" defaultValue={rupees(product?.price)} required className="field" />
              {sizeTotal != null && mainId && <p className="mt-1.5 text-sm text-muted">Sizes without a price of their own sell at this price.</p>}
            </F>
            <F label="Original price (₹, optional)" name="compareAtPrice" error={err("compareAtPrice")}>
              <input id="compareAtPrice" name="compareAtPrice" inputMode="decimal" defaultValue={rupees(product?.compareAtPrice)} className="field" />
            </F>
            {sizeTotal != null && mainId ? (
              <div>
                <p className="label">Stock</p>
                <input type="hidden" name="stock" value={sizeTotal} />
                <p className="rounded-2xl border border-line bg-mist px-4 py-3">
                  <b>{sizeTotal}</b> <span className="text-sm text-muted">pieces, the total of the sizes</span>
                </p>
                {sizeTotal === 0 && <p className="mt-1 text-sm text-amber-700">Shows as Sold out until a size has stock.</p>}
              </div>
            ) : (
              <F label="Stock" name="stock" error={err("stock")}>
                <input id="stock" name="stock" type="number" min={0} defaultValue={product?.stock ?? 1} className="field" />
              </F>
            )}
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
            <span className="text-muted">{product ? product.name : "New product"}</span>
          )}
        </span>
        <button className="btn-primary shrink-0 px-6 py-2.5" disabled={pending || preparing}>
          {pending ? "Saving…" : product ? "Save" : "Create"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, step, children }: { title: string; step?: number; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2.5 font-serif text-xl">
        {step != null && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mist font-sans text-sm text-plum">{step}</span>}
        {title}
      </h2>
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
