import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "halt-scroll",
  title: "Halt Scroll",
  description: "Ends the glide of a page or an area where it is, also in Firefox.",
} as const satisfies Item;
