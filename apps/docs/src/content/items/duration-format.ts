import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "duration-format",
  title: "Duration Format",
  description: "Reads and writes lengths of time, as words, short units, a clock or ISO text.",
  exports: [
    "DurationUnit",
    "FormatDurationOptions",
    "ParseDurationOptions",
    "ParsedDuration",
    "formatDuration",
    "parseDuration",
  ],
  size: {
    limit: 3200,
    why: "It writes lengths of time and reads typed ones in every language. A bundler takes only what is used, and most of it is the reading.",
  },
} as const satisfies Item;
