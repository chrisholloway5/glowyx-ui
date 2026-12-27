import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "stage-path-status",
  title: "Stage Path Status",
  description: "How a Stage Path ended, and how long it has been in its stage.",
} as const satisfies Item;
