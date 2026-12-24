import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "signature-picture",
  title: "Signature Picture",
  description: "Makes a clean picture of a drawn, typed or photographed signature.",
} as const satisfies Item;
