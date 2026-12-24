import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-logo",
  title: "Sample Logo",
  description: "Neutral marks and names of invented companies for drafts and examples.",
} as const satisfies Item;
