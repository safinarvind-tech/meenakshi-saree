/**
 * Date periods for the admin (dashboard cards, orders list, Excel download).
 * Days start at midnight Indian time, whatever the server's own time zone is.
 */

export const RANGES = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "6m": "Last 6 months",
  custom: "Custom dates",
} as const;
export type RangeKey = keyof typeof RANGES;
export const RANGE_KEYS = Object.keys(RANGES) as RangeKey[];

const DAY = 24 * 60 * 60 * 1000;
const isoDay = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-18" for a moment, in Indian time. */
export const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
/** Midnight Indian time at the start of a "YYYY-MM-DD" day. */
const istMidnight = (day: string) => new Date(`${day}T00:00:00+05:30`);

const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export type DateRange = { key: RangeKey; start: Date; end: Date; label: string; from: string; to: string };

/**
 * Works out the period from the URL. Anything missing or invalid falls back to today.
 * `end` is exclusive (midnight after the last day).
 */
export function resolveRange(key: unknown, from: unknown, to: unknown, now = new Date()): DateRange {
  const today = istMidnight(istDay(now));
  const tomorrow = new Date(today.getTime() + DAY);
  const k = typeof key === "string" && key in RANGES ? (key as RangeKey) : "today";
  const make = (start: Date, end: Date, label: string = RANGES[k]): DateRange => ({
    key: k,
    start,
    end,
    label,
    from: istDay(start),
    to: istDay(new Date(end.getTime() - 1)),
  });

  switch (k) {
    case "yesterday":
      return make(new Date(today.getTime() - DAY), today);
    case "7d":
      return make(new Date(today.getTime() - 6 * DAY), tomorrow);
    case "30d":
      return make(new Date(today.getTime() - 29 * DAY), tomorrow);
    case "6m": {
      const [y, m, d] = istDay(now).split("-").map(Number);
      const back = new Date(Date.UTC(y, m - 1 - 6, d));
      return make(istMidnight(back.toISOString().slice(0, 10)), tomorrow);
    }
    case "custom": {
      if (typeof from !== "string" || !isoDay.test(from)) return resolveRange("today", null, null, now);
      const toDay = typeof to === "string" && isoDay.test(to) ? to : from;
      let start = istMidnight(from);
      let end = new Date(istMidnight(toDay).getTime() + DAY);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return resolveRange("today", null, null, now);
      if (end <= start) [start, end] = [new Date(end.getTime() - DAY), new Date(start.getTime() + DAY)];
      const last = new Date(end.getTime() - 1);
      const label = istDay(start) === istDay(last) ? shortDate.format(start) : `${shortDate.format(start)} – ${shortDate.format(last)}`;
      return make(start, end, label);
    }
    default:
      return make(today, tomorrow);
  }
}
