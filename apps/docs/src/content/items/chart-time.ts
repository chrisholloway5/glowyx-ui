import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-time",
  title: "Chart Time",
  description: "Round ticks and short labels for a time axis, in the time zone you name.",
  exports: ["TimeUnit", "TimeValue"],
  size: {
    limit: 2_800,
    why: "It holds the sums for clocks, calendars and time zones that a date library would bring.",
  },
} as const satisfies Item;
