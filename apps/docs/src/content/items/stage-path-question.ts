import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "stage-path-question",
  title: "Stage Path Question",
  description: "What a Stage Path asks before it moves or ends.",
} as const satisfies Item;
