import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-early-text",
  title: "useEarlyText",
  description: "Takes over what was typed into a field before React woke the page of a server.",
} as const satisfies Item;
