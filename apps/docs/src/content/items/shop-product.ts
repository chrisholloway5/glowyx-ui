import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "shop-product",
  title: "Shop Product",
  description: "Which pictures and which price of a product go with the options that are chosen.",
  exports: ["productPhotos", "productPrice"],
} as const satisfies Item;
