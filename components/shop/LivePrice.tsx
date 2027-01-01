"use client";

import { useEffect, useState } from "react";
import { formatINR } from "@/lib/format";

/** AddToBag sends this with the chosen size's price (paise), so the price at the top follows the size. */
export const SIZE_PRICE_EVENT = "sm:size-price";

/** The big price on the product page: "From ₹…" while sizes cost different amounts and none is chosen yet. */
export function LivePrice({ min, max, compareAt }: { min: number; max: number; compareAt: number | null }) {
  const [chosen, setChosen] = useState<number | null>(null);
  useEffect(() => {
    const on = (e: Event) => setChosen((e as CustomEvent<number>).detail);
    window.addEventListener(SIZE_PRICE_EVENT, on);
    return () => window.removeEventListener(SIZE_PRICE_EVENT, on);
  }, []);
  const price = chosen ?? min;
  const from = chosen == null && max > min;
  return (
    <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:mt-5">
      <span className="text-3xl font-medium">
        {from && <span className="mr-1.5 text-xl font-normal text-muted">From </span>}
        {formatINR(price)}
      </span>
      {compareAt != null && compareAt > price && (
        <>
          <s className="text-lg text-muted">{formatINR(compareAt)}</s>
          <span className="rounded-full bg-success px-2.5 py-1 text-sm font-medium text-white">{Math.round((1 - price / compareAt) * 100)}% off</span>
        </>
      )}
    </div>
  );
}
