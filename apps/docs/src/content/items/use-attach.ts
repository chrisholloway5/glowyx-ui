import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-attach",
  title: "useAttach",
  description:
    "Runs a function on an element and undoes it again, also when another element takes its place.",
} as const satisfies Item;
