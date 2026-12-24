import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "crop-geometry",
  title: "Crop Geometry",
  description: "The sums of a crop on a picture that is flipped and turned.",
} as const satisfies Item;
