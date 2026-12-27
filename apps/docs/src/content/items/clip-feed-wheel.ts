import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "clip-feed-wheel",
  title: "Clip feed wheel",
  description: "Turns a wheel and the fading roll of a trackpad into single steps.",
} as const satisfies Item;
