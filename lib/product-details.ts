/** A row in a saree's details table, e.g. { label: "Zari", value: "Pure gold zari" }. */
export type DetailRow = { label: string; value: string };

export const MAX_DETAIL_ROWS = 20;

/** Rows a new saree starts with. The owner can rename, remove or add rows. */
export const DEFAULT_DETAIL_LABELS = ["Fabric", "Weave", "Zari"];

/** Label ideas offered while typing. */
export const SUGGESTED_DETAIL_LABELS = ["Fabric", "Weave", "Border", "Pallu", "Zari", "Body", "Blouse", "Silk Mark ID", "Weight", "Wash care"];

/** Reads the stored JSON safely, keeping only rows with both a label and a value. */
export function readDetails(json: unknown): DetailRow[] {
  if (!Array.isArray(json)) return [];
  return json
    .filter((r): r is DetailRow => typeof r?.label === "string" && typeof r?.value === "string")
    .map((r) => ({ label: r.label.trim(), value: r.value.trim() }))
    .filter((r) => r.label && r.value);
}

/** Text used by the shop search. */
export const detailsToText = (rows: DetailRow[]) => rows.map((r) => `${r.label} ${r.value}`).join(" ");
