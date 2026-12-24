import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "image-colors",
  title: "Image Colors",
  description: "Finds the main colours in a picture's pixels, on a server too.",
  exports: ["imageColors", "ImageColor", "ImageColors"],
} as const satisfies Item;
