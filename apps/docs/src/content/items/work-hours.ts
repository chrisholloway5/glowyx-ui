import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "work-hours",
  title: "Work Hours",
  description: "Adds up shifts, breaks and bookings, and finds overlaps and too short a rest.",
} as const satisfies Item;
