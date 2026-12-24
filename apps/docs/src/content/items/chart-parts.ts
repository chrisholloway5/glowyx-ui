import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-parts",
  title: "Chart parts",
  description:
    "The keyboard slider, legend, axes, tooltip and hidden table that Line Chart and Bar Chart share, and the locale they share with Donut Chart.",
  size: {
    limit: 4000,
    why: "The plot, its keys, the axes, the tooltip and the hidden table hang together, and every chart with axes needs all of them.",
  },
} as const satisfies Item;
