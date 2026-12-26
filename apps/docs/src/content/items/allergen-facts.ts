import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "allergen-facts",
  title: "Allergen Facts",
  description: "Tells whether a dish fits somebody who leaves out nuts, or that nobody can say.",
  exports: ["allergenCount", "allergenFit", "euAllergens"],
} as const satisfies Item;
