// Shared pricing rules. Used by the storefront (display) and the server (source of truth).
// All values in paise.

/** One choice the shop offers on a product, e.g. { id: "STITCHED", label: "Stitched to my measurements", price: 120000 }. */
export type ProductOption = { id: string; label: string; price: number };

/**
 * Per-product choices, set in the admin. Both lists are optional:
 * blouse = pick one (the first is the default), addOns = tick any.
 */
export type ProductOptions = { blouse: ProductOption[]; addOns: ProductOption[] };

export const MAX_OPTIONS = 8;

/** The choices every saree had before they became editable. Offered as a one-tap start in the admin. */
export const USUAL_SAREE_OPTIONS: ProductOptions = {
  blouse: [
    { id: "UNSTITCHED", label: "Unstitched blouse piece", price: 0 },
    { id: "STITCHED", label: "Stitched to my measurements", price: 1200_00 },
    { id: "DESIGNER", label: "Designer blouse", price: 3500_00 },
  ],
  addOns: [
    { id: "FALL_PICO", label: "Fall & pico", price: 250_00 },
    { id: "GIFT_WRAP", label: "Gift wrap", price: 150_00 },
  ],
};

const isOption = (o: unknown): o is ProductOption =>
  typeof o === "object" &&
  o !== null &&
  typeof (o as ProductOption).id === "string" &&
  typeof (o as ProductOption).label === "string" &&
  Number.isInteger((o as ProductOption).price) &&
  (o as ProductOption).price >= 0;

/** Reads the stored JSON safely. */
export function readOptions(json: unknown): ProductOptions {
  const o = (json ?? {}) as { blouse?: unknown; addOns?: unknown };
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(isOption).slice(0, MAX_OPTIONS) : []);
  return { blouse: list(o.blouse), addOns: list(o.addOns) };
}

/** Lines that need a measurement call after the order. */
export const needsMeasurements = (label: string) => /measure/i.test(label);

/**
 * Price of one piece with the chosen options. Returns null when a choice is not offered on this product
 * (e.g. the shop changed the options after the customer added it to the bag).
 */
export function priceWithOptions(base: number, options: ProductOptions, blouseId: string, addOnIds: string[]) {
  let price = base;
  let blouse: ProductOption | undefined;
  if (options.blouse.length > 0) {
    blouse = blouseId ? options.blouse.find((b) => b.id === blouseId) : options.blouse[0];
    if (!blouse) return null;
    price += blouse.price;
  }
  const addOns: ProductOption[] = [];
  for (const id of new Set(addOnIds)) {
    const a = options.addOns.find((x) => x.id === id);
    if (!a) return null;
    addOns.push(a);
    price += a.price;
  }
  return { price, blouse, addOns };
}

/** "Stitched to my measurements · Fall & pico", for the bag and order lines. */
export const optionText = (blouse: ProductOption | undefined, addOns: ProductOption[]) =>
  [blouse?.label, ...addOns.map((a) => a.label)].filter(Boolean).join(" · ");

export const FREE_SHIPPING_ABOVE = 5000_00;
export const SHIPPING_FEE = 150_00;

export function shippingFor(subtotalAfterDiscount: number) {
  if (subtotalAfterDiscount === 0 || subtotalAfterDiscount >= FREE_SHIPPING_ABOVE) return 0;
  return SHIPPING_FEE;
}
