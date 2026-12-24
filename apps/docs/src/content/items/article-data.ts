import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "article-data",
  title: "Article Data",
  description:
    "The shape of an article and the small sums blogs need: order, time to read, related.",
} as const satisfies Item;
