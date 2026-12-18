"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { needsMeasurements, optionText, priceWithOptions, type ProductOptions } from "@/lib/pricing";
import { formatINR } from "@/lib/format";

type Props = {
  /** options: the blouse choices and add-ons set on this product in the admin (either list may be empty). */
  product: { id: string; slug: string; name: string; price: number; stock: number; image: string | null; options: ProductOptions };
};

export function AddToBag({ product }: Props) {
  const add = useCart((s) => s.add);
  const { options } = product;
  const [blouse, setBlouse] = useState(options.blouse[0]?.id ?? "");
  const [addOns, setAddOns] = useState<string[]>([]);
  const [added, setAdded] = useState(false);
  const soldOut = product.stock <= 0;
  const chosen = priceWithOptions(product.price, options, blouse, addOns);
  const price = chosen?.price ?? product.price;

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

  function handleAdd() {
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      unitPrice: price,
      blouse,
      addOns,
      optionText: chosen ? optionText(chosen.blouse, chosen.addOns) : "",
      quantity: 1,
      maxQuantity: product.stock,
    });
    setAdded(true);
  }

  return (
    <div className="space-y-6">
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
        <button type="button" onClick={handleAdd} disabled={soldOut} className="btn-primary flex-1 py-4 text-base">
          {added ? <Check className="size-5" /> : <ShoppingBag className="size-5" strokeWidth={1.6} />}
          {soldOut ? "Sold out" : added ? "Added to bag" : `Add to bag · ${formatINR(price)}`}
        </button>
        {added && (
          <Link href="/cart" className="btn-gold py-4 text-base">
            View bag & checkout
          </Link>
        )}
      </div>
      {!soldOut && product.stock <= 2 && <p className="text-sm text-danger">Only {product.stock} left. Many of our sarees are one of a kind.</p>}

      {!soldOut && (
        <div
          className={`fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-mist/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-300 lg:hidden ${
            showBar ? "translate-y-0" : "translate-y-full"
          }`}
          aria-hidden={!showBar}
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-muted">{product.name}</span>
            <span className="block font-medium">{formatINR(price)}</span>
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
