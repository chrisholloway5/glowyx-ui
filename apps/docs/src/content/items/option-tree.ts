import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "option-tree",
  title: "Option Tree",
  description: "Walks, searches and ticks nested options: the logic behind tree choices.",
  exports: [
    "OptionNode",
    "OptionRow",
    "OptionMatch",
    "OptionSearch",
    "CheckState",
    "FlattenOptionsOptions",
    "flattenOptions",
    "findPath",
    "leavesOf",
    "checkState",
    "toggleNode",
    "checkedLeaves",
    "checkedValues",
    "searchTree",
  ],
} as const satisfies Item;
