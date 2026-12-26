import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-export-path",
  title: "Chart Export Path",
  description: "Carries the paths and boxes of a page into the pixels of a picture.",
} as const satisfies Item;
