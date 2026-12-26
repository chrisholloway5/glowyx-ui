import type { Item } from "../item.ts";

// Without `exports`: the templates take the rules from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "member-rules",
  title: "Member Rules",
  description: "Says who may change, remove or invite whom, with the reason when it isn't allowed.",
} as const satisfies Item;
