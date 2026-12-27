import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-changes",
  title: "Data Grid Changes",
  description: "Asks for new values, and shows which are being saved or were refused.",
} as const satisfies Item;
