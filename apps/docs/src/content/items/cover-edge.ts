import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "cover-edge",
  title: "Cover edge",
  description: "Tells toasts how much of the window's lower end a sticky bar covers right now.",
} as const satisfies Item;
