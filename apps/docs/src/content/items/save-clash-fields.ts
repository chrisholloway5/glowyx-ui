import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "save-clash-fields",
  title: "Save Clash Fields",
  description: "Joins what two people saved of one record, and the words of a Save Clash.",
  exports: [
    "ClashField",
    "JoinedFields",
    "SaveClashChoices",
    "SaveClashLabels",
    "SaveClashSide",
    "joinFields",
  ],
} as const satisfies Item;
