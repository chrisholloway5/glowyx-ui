import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "globe-land",
  title: "Globe Land",
  description: "Which dots of an even spiral over the globe lie on land, in some 2 KB.",
} as const satisfies Item;
