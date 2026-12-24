import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-color-scale",
  title: "Chart Colour Scale",
  description:
    "Turns numbers into a few steps of colour, each with a text colour that reads on it.",
  exports: ["ColorScaleOptions"],
} as const satisfies Item;
