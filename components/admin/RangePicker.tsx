"use client";

import { useRef, useState } from "react";
import { RANGES, RANGE_KEYS, type RangeKey } from "@/lib/date-range";

type Props = {
  /** URL names for this picker, so two pickers on one page don't clash. */
  names: { range: string; from: string; to: string };
  value: RangeKey;
  from: string;
  to: string;
  /** Other URL values to keep when this picker changes (e.g. the other card's period). */
  keep?: Record<string, string>;
  label: string;
  className?: string;
};

/**
 * Small period menu: Today, Yesterday, Last 7 days, Last 30 days, Last 6 months, Custom dates.
 * A plain GET form, so it also works before the page's JavaScript loads.
 */
export function RangePicker({ names, value, from, to, keep = {}, label, className = "" }: Props) {
  const [range, setRange] = useState<RangeKey>(value);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} className={`flex flex-wrap items-center gap-2 ${className}`}>
      {Object.entries(keep).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <select
        name={names.range}
        value={range}
        aria-label={label}
        onChange={(e) => {
          const next = e.target.value as RangeKey;
          setRange(next);
          if (next !== "custom") queueMicrotask(() => form.current?.requestSubmit());
        }}
        className="cursor-pointer rounded-lg border border-line bg-white py-1.5 pr-7 pl-2.5 text-sm"
      >
        {RANGE_KEYS.map((k) => (
          <option key={k} value={k}>
            {RANGES[k]}
          </option>
        ))}
      </select>
      {range === "custom" && (
        <>
          <input
            type="date"
            name={names.from}
            defaultValue={from}
            required
            aria-label="From date"
            className="rounded-lg border border-line bg-white px-2 py-1 text-sm"
          />
          <span className="text-sm text-muted">to</span>
          <input
            type="date"
            name={names.to}
            defaultValue={to}
            required
            aria-label="To date"
            className="rounded-lg border border-line bg-white px-2 py-1 text-sm"
          />
          <button className="rounded-lg bg-plum px-3 py-1.5 text-sm text-white">Show</button>
        </>
      )}
    </form>
  );
}
