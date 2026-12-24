import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "copy-text",
  title: "Copy Text",
  description: "Puts text or rich text on the clipboard, also where the clipboard API is missing.",
  exports: ["copyText", "CopySource"],
} as const satisfies Item;
