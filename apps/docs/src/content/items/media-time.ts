import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "media-time",
  title: "Media Time",
  description: "Writes a length of time as a clock, as spoken words and as an ISO duration.",
  exports: ["ClockOptions", "formatClock", "isoDuration", "parseClock", "spokenTime"],
} as const satisfies Item;
