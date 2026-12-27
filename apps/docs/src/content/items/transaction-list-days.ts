import type { Item } from "../item.ts";

// Without `exports`: Transaction List hands on the type of a status, and the rest is its own.
export default {
  kind: "lib",
  id: "transaction-list-days",
  title: "Transaction List Days",
  description: "Which payments stand under which day, and what a day moved, to the cent.",
} as const satisfies Item;
