import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "key-letter",
  title: "Key Letter",
  description: "The letter of a key for a shortcut, by its place on a keyboard with other letters.",
} as const satisfies Item;
