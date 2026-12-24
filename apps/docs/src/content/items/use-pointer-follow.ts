import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-pointer-follow",
  title: "usePointerFollow",
  description:
    "Follows a mouse, a pen or the keyboard's focus over an element with a spring, without rendering.",
} as const satisfies Item;
