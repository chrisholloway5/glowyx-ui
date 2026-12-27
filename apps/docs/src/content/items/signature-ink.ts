import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "signature-ink",
  title: "Signature Ink",
  description: "Turns the way of a pen into a line whose width follows the hand.",
} as const satisfies Item;
