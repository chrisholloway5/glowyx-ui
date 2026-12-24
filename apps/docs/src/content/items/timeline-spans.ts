import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "timeline-spans",
  title: "Timeline Spans",
  description:
    "Reads spans of time, finds rows for those that overlap and joins those too short to see.",
} as const satisfies Item;
