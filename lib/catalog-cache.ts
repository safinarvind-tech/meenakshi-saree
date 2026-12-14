import { updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";

/**
 * Clears the cached shop data so the next visitor sees the change straight away.
 * Call from Server Actions after anything that changes what the shop shows:
 * sarees, photos, categories, banners, and stock (orders placed or cancelled).
 */
export function refreshCatalog() {
  updateTag(CATALOG_TAG);
}
