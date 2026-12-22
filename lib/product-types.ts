/**
 * What the product form asks for, by main category (Sarees, Kurtis, Women's Wear, Men's Wear, Swamy Gifting).
 * Every field is optional. The detail rows can be renamed, removed or added to in the form.
 */
export type ProductType = {
  /** Name used in the form, e.g. "Saree details". */
  noun: string;
  /** Detail rows a new product of this type starts with. */
  rows: string[];
  /** Sarees also have a length and a blouse piece. */
  saree: boolean;
  // Sizes (S, M, L…) are set in their own step of the form, with stock and a photo for each.
};

const TYPES: Record<string, ProductType> = {
  sarees: { noun: "Saree", rows: ["Zari", "Fabric", "Weave"], saree: true },
  kurtis: { noun: "Kurti", rows: ["Fabric", "Fit", "Sleeve", "Neck"], saree: false },
  "womens-wear": { noun: "Product", rows: ["Fabric", "Set includes"], saree: false },
  "mens-wear": { noun: "Product", rows: ["Fabric", "Fit"], saree: false },
  "swamy-gifting-collections": { noun: "Gift", rows: ["Material", "Size"], saree: false },
};

const OTHER: ProductType = { noun: "Product", rows: ["Fabric"], saree: false };

/** The form settings for a main category, found by its web address name (slug). */
export const productType = (mainSlug: string | null | undefined): ProductType => (mainSlug && TYPES[mainSlug]) || OTHER;
