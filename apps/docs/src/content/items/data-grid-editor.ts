import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-editor",
  title: "Data Grid Editor",
  description: "The fields for text and numbers in a Data Grid, and the keys of any other editor.",
  exports: [
    "GridEditorKeys",
    "GridFieldEditor",
    "GridFieldEditorProps",
    "GridNumberEditor",
    "GridTextEditor",
    "UseGridEditorOptions",
    "useGridEditor",
  ],
} as const satisfies Item;
