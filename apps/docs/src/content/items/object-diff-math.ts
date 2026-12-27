import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "object-diff-math",
  title: "Data Diff Math",
  description: "What differs between two values, path by path, for a page or on a server.",
  exports: [
    "ObjectDiffEntry",
    "ObjectDiffKind",
    "ObjectDiffOptions",
    "diffObjects",
    "listIds",
    "plainValue",
  ],
} as const satisfies Item;
