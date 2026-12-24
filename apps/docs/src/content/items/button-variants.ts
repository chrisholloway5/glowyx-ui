import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "button-variants",
  title: "Button variants",
  description: "The classes of a button, for any element that should look like one.",
  exports: ["buttonVariants"],
} as const satisfies Item;
