import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "diff-prose",
  title: "Diff Prose",
  description: "Compares two versions of a text, and gives the changes in pieces that make sense.",
  exports: ["DiffProseOptions", "ProseChange", "diffProse"],
} as const satisfies Item;
