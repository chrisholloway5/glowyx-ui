import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "region-list",
  title: "Region List",
  description: "The list of countries that Country Select and Phone Input open.",
} as const satisfies Item;
