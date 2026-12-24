import type { Item } from "../item.ts";

// Without `exports`: the templates take the types and the samples from their own file, and they stay
// out of glowyx-ui.
export default {
  kind: "lib",
  id: "account-data",
  title: "Account Data",
  description:
    "The types and the invented people, workspace, devices and bills of account templates.",
} as const satisfies Item;
