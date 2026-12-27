import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-store",
  title: "Data Grid Store",
  description:
    "What a Data Grid remembers beside its rows, and the types of its parts and features.",
  exports: [
    "DataGridHandle",
    "DataGridState",
    "GridChange",
    "GridEditor",
    "GridEditorProps",
    "GridFeature",
    "GridMark",
    "GridMove",
    "GridPlace",
    "GridRange",
    "applyGridChanges",
  ],
} as const satisfies Item;
