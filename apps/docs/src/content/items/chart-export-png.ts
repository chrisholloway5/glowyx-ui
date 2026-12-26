import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-export-png",
  title: "Chart Export PNG",
  description: "Draws the text of an SVG file as a PNG, with the page's web fonts.",
} as const satisfies Item;
