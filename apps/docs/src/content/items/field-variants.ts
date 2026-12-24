import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "field-variants",
  title: "Field Variants",
  description: "Three looks for every typing control: outlined, soft fill and plain.",
  exports: ["FieldVariant", "fieldVariants"],
} as const satisfies Item;
