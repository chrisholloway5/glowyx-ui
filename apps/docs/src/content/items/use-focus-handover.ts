import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-focus-handover",
  title: "useFocusHandover",
  description: "Moves the focus on when the part that has it is replaced by another.",
} as const satisfies Item;
