import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-editing-fields",
  title: "Data Grid Editing Fields",
  description: "The editors of a Data Grid for choices, ticks, days, long texts, tags and links.",
  exports: [
    "GridCheckboxEditor",
    "GridDateEditor",
    "GridLinkEditor",
    "GridLongTextEditor",
    "GridSelectEditor",
    "GridTagsEditor",
  ],
} as const satisfies Item;
