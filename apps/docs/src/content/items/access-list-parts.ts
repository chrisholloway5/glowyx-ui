import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "access-list-parts",
  title: "Access List Parts",
  description: "A right as a select or as text, for Access List and the pieces that add to it.",
} as const satisfies Item;
