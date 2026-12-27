import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "deletion-check-verdict",
  title: "Deletion Check Verdict",
  description: "Whether Deletion Check may offer to delete, and from which day.",
} as const satisfies Item;
