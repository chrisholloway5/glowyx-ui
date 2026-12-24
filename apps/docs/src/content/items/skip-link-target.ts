import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "skip-link-target",
  title: "Skip Link Target",
  description: "Moves the focus to a part of the page that takes none by itself, such as main.",
} as const satisfies Item;
