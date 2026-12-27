import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-window-order",
  title: "useWindowOrder",
  description: "Which of the open windows is in front, and F6 between them and the page.",
} as const satisfies Item;
