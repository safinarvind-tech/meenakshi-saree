"use client";

import { useSyncExternalStore } from "react";

const fmt = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

const subscribe = (onTick: () => void) => {
  const t = setInterval(onTick, 1000);
  return () => clearInterval(t);
};
const currentSecond = () => Math.floor(Date.now() / 1000);
const noTimeOnServer = () => 0;

/** Today's date and the time, ticking every second, 12-hour Indian time. */
export function LiveClock() {
  const second = useSyncExternalStore(subscribe, currentSecond, noTimeOnServer);
  return <p className="text-sm text-muted tabular-nums sm:text-base">{second ? fmt.format(new Date(second * 1000)).replace(" at ", " · ") : " "}</p>;
}
