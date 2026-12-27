import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "address-formats",
  title: "Address Formats",
  description: "How addresses are written in each country: order, needed parts and their names.",
  exports: ["addressFormat"],
  size: {
    limit: 6500,
    why: "Most of it is the table: the order of the parts in 57 countries, and the regions of nine.",
  },
} as const satisfies Item;
