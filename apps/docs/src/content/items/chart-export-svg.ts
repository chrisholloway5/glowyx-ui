import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-export-svg",
  title: "Chart Export SVG",
  description: "Reads a finished chart from the page and writes it as an SVG file.",
  exports: ["chartToSvg", "ChartExportPart", "ChartToSvgOptions"],
  size: {
    limit: 9500,
    why: "It draws all of what charts are made of: boxes, borders, gradients, texts in their lines, clips, turned and scrolled parts, and every SVG shape with its patterns and arrows, on pages of both directions. Only pages with an export load it.",
  },
} as const satisfies Item;
