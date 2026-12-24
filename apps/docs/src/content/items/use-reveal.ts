import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-reveal",
  title: "useReveal",
  description:
    "Says when a CSS reveal should wait, play and rest: it plays once, when its element is first seen. Without script it plays at load.",
} as const satisfies Item;
