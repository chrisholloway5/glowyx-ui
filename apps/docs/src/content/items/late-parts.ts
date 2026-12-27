import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "late-parts",
  title: "Late Parts",
  description:
    "Fetches what a button opens once the page stands, and hands the focus and the press over.",
} as const satisfies Item;
