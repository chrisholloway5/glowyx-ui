import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "diff-lines",
  title: "Diff Lines",
  description: "Compares two texts and gives the lines and words that came, went or stayed.",
  exports: [
    "DiffHunk",
    "DiffLine",
    "DiffLinesOptions",
    "DiffPatchFile",
    "DiffWord",
    "diffLines",
    "diffWords",
    "parsePatch",
  ],
  size: {
    limit: 4200,
    why: "It finds the shortest edit without freezing a page, pairs lines, marks words and reads patches. An app carries only what it calls.",
  },
} as const satisfies Item;
