import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mask-painter-drawing",
  title: "Mask Painter Drawing",
  description: "The strokes of a mask, how they are drawn and undone, and the file they become.",
} as const satisfies Item;
