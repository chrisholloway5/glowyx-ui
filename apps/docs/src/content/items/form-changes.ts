import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "form-changes",
  title: "Form Changes",
  description: "Tells which fields of a form differ from an earlier moment, and puts them back.",
} as const satisfies Item;
