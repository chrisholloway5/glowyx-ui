import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "focus-after-menu",
  title: "Focus After Menu",
  description:
    "Whether the focus has gone on from a menu or another popup that closes, such as into a dialog.",
} as const satisfies Item;
