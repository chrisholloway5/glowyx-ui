import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mask-painter-drawing",
  title: "Mask Painter Drawing",
  description: "The strokes of a mask, how they are drawn and undone, and the file they become.",
  size: {
    limit: 2900,
    why: "It draws, undoes and counts the mask, finds its outline, reads three kinds of mask and writes three.",
  },
} as const satisfies Item;
