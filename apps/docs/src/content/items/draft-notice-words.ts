import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "draft-notice-words",
  title: "Draft Notice Words",
  description: "The words of a draft notice, and how it writes the time of a draft.",
  exports: ["DraftNoticeLabels"],
} as const satisfies Item;
