"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { needsMeasurements, optionText, priceWithOptions, type ProductOptions } from "@/lib/pricing";
import { formatINR } from "@/lib/format";
import { priceRange, sizePrice, type SizeOption } from "@/lib/sizes";
import { SIZE_PRICE_EVENT } from "./LivePrice";

/** Tells the photo gallery to show this photo (a size's own photo). */
export const SHOW_PHOTO_EVENT = "sm:show-photo";

type Props = {
  /** options: the blouse choices and add-ons set on this product in the admin (either list may be empty). */
  product: { id: string; slug: string; name: string; price: number; stock: number; image: string | null; options: ProductOptions; sizes: SizeOption[] };
};

export function AddToBag({ product }: Props) {
  const add = useCart((s) => s.add);
  const { options, sizes } = product;
  const [blouse, setBlouse] = useState(options.blouse[0]?.id ?? "");
  // A product with just one size (in stock) has it chosen already; otherwise the customer picks one
  const [size, setSize] = useState(sizes.length === 1 && sizes[0].stock > 0 ? sizes[0].label : "");
  const [sizeError, setSizeError] = useState(false);
  const sizeBox = useRef<HTMLFieldSetElement>(null);
  const chosenSize = sizes.find((z) => z.label === size);
  const available = chosenSize ? chosenSize.stock : product.stock;
  const [addOns, setAddOns] = useState<string[]>([]);
  const [added, setAdded] = useState(false);
  // How many to add: − / + or typed. Kept between 1 and the pieces in stock (of the chosen size).
  const [qtyText, setQtyText] = useState("1");
  const maxQty = Math.max(1, available);
  const qty = Math.min(Math.max(1, Number(qtyText) || 1), maxQty);
  const setQty = (n: number) => {
    setQtyText(String(Math.min(Math.max(1, n), maxQty)));
    setAdded(false);
  };
  const soldOut = product.stock <= 0;
  // A size with its own price costs that; before a size is chosen, the lowest size price
  const range = priceRange(product.price, sizes);
  const sizesDiffer = range.max > range.min;
  const base = chosenSize ? sizePrice(product.price, chosenSize) : range.min;
  const chosen = priceWithOptions(base, options, blouse, addOns);
  const price = chosen?.price ?? base;

  // Phones: when the main button scrolls off screen, show a fixed bar at the bottom.
  const mainButton = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = mainButton.current;
    if (!el) return;
    // A scroll check (not IntersectionObserver) so it also works when the page jumps, e.g. scroll restore on Back.
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setShowBar(el.getBoundingClientRect().bottom < 0));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function toggleAddOn(a: string) {
    setAdded(false);
    setAddOns((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  }

  function pickSize(z: SizeOption) {
    setSize(z.label);
    setSizeError(false);
    setQtyText((t) => String(Math.min(Math.max(1, Number(t) || 1), Math.max(1, z.stock)))); // not more than this size has
    window.dispatchEvent(new CustomEvent(SIZE_PRICE_EVENT, { detail: sizePrice(product.price, z) }));
    setAdded(false);
    if (z.image) window.dispatchEvent(new CustomEvent(SHOW_PHOTO_EVENT, { detail: z.image }));
  }

  function handleAdd() {
    if (sizes.length > 0 && !chosenSize) {
      setSizeError(true);
      sizeBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: chosenSize?.image ?? product.image,
      unitPrice: price,
      size: chosenSize?.label ?? "",
      blouse,
      addOns,
      optionText: [chosenSize ? `Size ${chosenSize.label}` : "", chosen ? optionText(chosen.blouse, chosen.addOns) : ""].filter(Boolean).join(" · "),
      quantity: qty,
      maxQuantity: available,
    });
    setAdded(true);
  }

  return (
    <div className="space-y-6">
      {sizes.length > 0 && (
        <fieldset ref={sizeBox}>
          <legend className="mb-3 font-serif text-lg text-plum">Size{size ? <span className="font-sans text-base text-ink">: {size}</span> : null}</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
            {sizes.map((z) => {
              const out = z.stock <= 0;
              const on = size === z.label;
              return (
                <button
                  key={z.label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={out}
                  onClick={() => pickSize(z)}
                  title={out ? `${z.label}: sold out` : z.label}
                  className={`min-h-11 min-w-14 cursor-pointer rounded-xl border px-4 text-base transition ${
                    on ? "border-plum bg-plum text-white" : "border-line bg-white hover:border-plum"
                  } disabled:cursor-not-allowed disabled:text-muted disabled:line-through disabled:opacity-50`}
                >
                  {z.label}
                  {sizesDiffer && <span className={`block text-xs ${on ? "text-white/85" : "text-muted"}`}>{formatINR(sizePrice(product.price, z))}</span>}
                </button>
              );
            })}
          </div>
          {sizeError && (
            <p className="mt-2 text-sm text-danger" role="alert">
              Please choose a size.
            </p>
          )}
        </fieldset>
      )}

      {options.blouse.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-serif text-lg text-plum">Blouse</legend>
          <div className="grid gap-2">
            {options.blouse.map(({ id: k, label, price: extra }) => (
              <label
                key={k}
                className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 transition ${
                  blouse === k ? "border-plum bg-white" : "border-line hover:border-ink/40"
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="blouse"
                    value={k}
                    checked={blouse === k}
                    onChange={() => {
                      setBlouse(k);
                      setAdded(false);
                    }}
                    className="accent-plum"
                  />
                  {label}
                </span>
                <span className="text-sm text-muted">{extra ? `+ ${formatINR(extra)}` : "Included"}</span>
              </label>
            ))}
          </div>
          {chosen?.blouse && needsMeasurements(chosen.blouse.label) && (
            <p className="mt-2 text-sm text-muted">We&apos;ll call you on WhatsApp after the order to take your measurements.</p>
          )}
        </fieldset>
      )}

      {options.addOns.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-serif text-lg text-plum">Add-ons</legend>
          <div className="flex flex-wrap gap-2">
            {options.addOns.map(({ id: a, label, price: extra }) => (
              <label
                key={a}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-base transition ${
                  addOns.includes(a) ? "border-plum bg-white" : "border-line"
                }`}
              >
                <input type="checkbox" checked={addOns.includes(a)} onChange={() => toggleAddOn(a)} className="accent-plum" />
                {label} <span className="text-muted">{extra ? `+ ${formatINR(extra)}` : "Free"}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div ref={mainButton} className="flex flex-col gap-3 sm:flex-row">
        <div className="flex flex-1 gap-3">
          {!soldOut && (
            <div className="flex h-14 shrink-0 items-center rounded-lg border border-line bg-white" role="group" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQty(qty - 1)}
                disabled={qty <= 1}
                aria-label="One less"
                className="grid h-full w-10 cursor-pointer place-items-center text-ink sm:w-12 hover:text-plum disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Minus className="size-4" />
              </button>
              <input
                value={qtyText}
                onChange={(e) => {
                  setQtyText(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setAdded(false);
                }}
                onBlur={() => setQty(Number(qtyText) || 1)}
                inputMode="numeric"
                aria-label="Quantity"
                className="h-full w-11 border-x border-line bg-transparent sm:w-12 text-center text-lg outline-none focus:bg-mist"
              />
              <button
                type="button"
                onClick={() => setQty(qty + 1)}
                disabled={qty >= maxQty}
                aria-label="One more"
                className="grid h-full w-10 cursor-pointer place-items-center text-ink sm:w-12 hover:text-plum disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
          <button type="button" onClick={handleAdd} disabled={soldOut} className="btn-primary flex-1 px-4 py-4 text-base whitespace-nowrap sm:px-6">
            {added ? <Check className="size-5" /> : <ShoppingBag className="size-5" strokeWidth={1.6} />}
            {soldOut ? "Sold out" : added ? "Added to bag" : `Add to bag · ${sizesDiffer && !chosenSize ? "from " : ""}${formatINR(price * qty)}`}
          </button>
        </div>
        {added && (
          <Link href="/cart" className="btn-gold py-4 text-base">
            View bag & checkout
          </Link>
        )}
      </div>
      {!soldOut && (sizes.length === 0 || chosenSize) && available > 0 && available <= 2 && (
        <p className="text-sm text-danger">
          Only {available} left{chosenSize ? ` in size ${chosenSize.label}` : ""}.{sizes.length === 0 ? " Many of our sarees are one of a kind." : ""}
        </p>
      )}

      {!soldOut && (
        <div
          className={`fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-mist/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-300 lg:hidden ${
            showBar ? "translate-y-0" : "translate-y-full"
          }`}
          aria-hidden={!showBar}
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-muted">{product.name}</span>
            <span className="block font-medium">
              {sizesDiffer && !chosenSize ? "From " : ""}
              {formatINR(price)}
            </span>
          </span>
          {added ? (
            <Link href="/cart" tabIndex={showBar ? 0 : -1} className="btn-gold shrink-0 px-5">
              View bag
            </Link>
          ) : (
            <button type="button" onClick={handleAdd} tabIndex={showBar ? 0 : -1} className="btn-primary shrink-0 px-5">
              <ShoppingBag className="size-[18px]" strokeWidth={1.6} /> Add to bag
            </button>
          )}
        </div>
      )}
    </div>
  );
}
