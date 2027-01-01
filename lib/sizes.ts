/** Sizes (S, M, L…) offered on a product, each with its own stock, an optional price of its own and an optional photo. */

/** One-tap sizes in the admin, in the order customers expect. */
export const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Free size"] as const;
export const MAX_SIZES = 20;

/** price: paise, or null when the size costs the product's selling price. */
export type SizeOption = { label: string; stock: number; image: string | null; price: number | null };

/** What one size costs: its own price, or the product's selling price. */
export const sizePrice = (productPrice: number, size?: { price: number | null } | null) => size?.price ?? productPrice;

/** Lowest and highest price across the sizes (just the product price when there are no sizes). */
export function priceRange(productPrice: number, sizes: { price: number | null }[]) {
  const prices = sizes.length ? sizes.map((z) => sizePrice(productPrice, z)) : [productPrice];
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Standard sizes first (S before M before L…), then the shop's own sizes in the order they were added. */
export function sizeRank(label: string) {
  const i = STANDARD_SIZES.findIndex((s) => s.toLowerCase() === label.toLowerCase());
  return i === -1 ? STANDARD_SIZES.length : i;
}

/** What was chosen on an order line, in words: "Size XL · Stitched to my measurements · Gift wrap". */
export function itemChoices(item: { size?: string | null; blouseOption: string | null; addOns: string[] }) {
  return [item.size ? `Size ${item.size}` : null, item.blouseOption, ...item.addOns].filter(Boolean).join(" · ");
}
