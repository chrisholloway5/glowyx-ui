import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "scroll-box",
  title: "Scroll Box",
  description:
    "A box that scrolls, and a stop for the Tab key only while there is something to scroll.",
  exports: ["ScrollBox", "ScrollBoxProps"],
} as const satisfies Item;
