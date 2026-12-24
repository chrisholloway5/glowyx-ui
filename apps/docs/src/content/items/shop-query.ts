import type { Item } from "../item.ts";

// Without `exports`: the list templates take it from its own file, and it stays out of glowyx-ui, which
// has useAddressState for the same job in a browser alone.
export default {
  kind: "lib",
  id: "shop-query",
  title: "Shop Query",
  description: "Keeps filters, sorting and page of a product list in the address, for any router.",
} as const satisfies Item;
