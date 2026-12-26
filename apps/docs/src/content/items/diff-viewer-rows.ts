import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "diff-viewer-rows",
  title: "Diff Viewer Rows",
  description: "Works out which lines of a comparison show, in which rows, and in which pieces.",
} as const satisfies Item;
