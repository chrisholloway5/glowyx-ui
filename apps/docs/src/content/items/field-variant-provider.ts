import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "field-variant-provider",
  title: "Field Variant Provider",
  description: "Sets the look of every field inside it, for a form, a toolbar or a table.",
  exports: ["FieldVariantContext", "FieldVariantProvider", "FieldVariantProviderProps"],
} as const satisfies Item;
