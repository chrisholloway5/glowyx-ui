import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "text-copies",
  title: "Text Copies",
  description: "Keeps one copy of a text to be read aloud and another to move.",
  exports: ["textCopies"],
} as const satisfies Item;
