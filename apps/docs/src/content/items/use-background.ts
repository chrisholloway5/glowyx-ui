import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-background",
  title: "useBackground",
  description:
    "The root's props, the pace and the colours of a background that moves, and whether it moves now.",
} as const satisfies Item;
