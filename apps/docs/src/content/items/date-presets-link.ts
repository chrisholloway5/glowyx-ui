import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-presets-link",
  title: "Date Presets Link",
  description: "How a date picker tells the presets inside its popup what is chosen.",
} as const satisfies Item;
