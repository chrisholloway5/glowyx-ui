import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sequence-diagram-lines",
  title: "Sequence Diagram Lines",
  description: "The life lines, bars and arrows of a sequence diagram.",
} as const satisfies Item;
