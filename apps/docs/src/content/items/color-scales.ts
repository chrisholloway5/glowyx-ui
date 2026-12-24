import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "color-scales",
  title: "Colour Scales",
  description: "Twenty-four families of colour in twelve steps with a job each, by day and night.",
  exports: ["ColorFamily", "colorFamilies"],
} as const satisfies Item;
