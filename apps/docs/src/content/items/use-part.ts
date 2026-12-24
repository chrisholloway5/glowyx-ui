import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-part",
  title: "usePart",
  description:
    "Builds a component part on a plain element: its data-slot and classes, then the caller's className and props.",
} as const satisfies Item;
