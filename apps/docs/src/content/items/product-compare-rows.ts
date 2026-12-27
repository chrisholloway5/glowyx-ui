import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "product-compare-rows",
  title: "Product Compare Rows",
  description: "Whether a row of Product Compare is the same for all, and which value is best.",
} as const satisfies Item;
