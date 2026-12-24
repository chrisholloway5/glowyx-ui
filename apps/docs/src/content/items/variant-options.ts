import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "variant-options",
  title: "Variant Options",
  description: "Works out which options of a product exist, are in stock and go together.",
  exports: [
    "findVariant",
    "optionStates",
    "nearestVariant",
    "ProductOption",
    "ProductVariant",
    "ChosenOptions",
    "OptionState",
  ],
} as const satisfies Item;
