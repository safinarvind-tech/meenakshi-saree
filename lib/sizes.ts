/** Sizes (S, M, L…) offered on a product, each with its own stock and an optional photo. */

/** One-tap sizes in the admin, in the order customers expect. */
export const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Free size"] as const;
export const MAX_SIZES = 20;

export type SizeOption = { label: string; stock: number; image: string | null };

/** Standard sizes first (S before M before L…), then the shop's own sizes in the order they were added. */
export function sizeRank(label: string) {
  const i = STANDARD_SIZES.findIndex((s) => s.toLowerCase() === label.toLowerCase());
  return i === -1 ? STANDARD_SIZES.length : i;
}

/** What was chosen on an order line, in words: "Size XL · Stitched to my measurements · Gift wrap". */
export function itemChoices(item: { size?: string | null; blouseOption: string | null; addOns: string[] }) {
  return [item.size ? `Size ${item.size}` : null, item.blouseOption, ...item.addOns].filter(Boolean).join(" · ");
}
