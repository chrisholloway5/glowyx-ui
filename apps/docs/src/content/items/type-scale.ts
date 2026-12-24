import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "type-scale",
  title: "Type Scale",
  description: "Sizes, line heights and spacing for all text, as variables, in five ready scales.",
  exports: [
    "typeScale",
    "typeScaleCss",
    "typeScales",
    "textStyles",
    "TextStyle",
    "TypeStep",
    "TypeScale",
    "TypeScaleName",
    "TypeScaleOptions",
  ],
} as const satisfies Item;
