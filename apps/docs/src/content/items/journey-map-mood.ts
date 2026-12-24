import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "journey-map-mood",
  title: "Journey Map Mood",
  description:
    "Where the points of a journey's mood stand, and the piece of their line in each stage.",
  exports: ["JourneyMapMoodPoint"],
} as const satisfies Item;
