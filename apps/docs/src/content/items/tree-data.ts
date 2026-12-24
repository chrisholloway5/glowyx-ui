import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tree-data",
  title: "Tree Data",
  description: "Builds, flattens and changes nested data, on a server or in the browser.",
  exports: [
    "TreeNode",
    "TreeNodeOfRow",
    "TreeRow",
    "FlattenTreeOptions",
    "flattenTree",
    "treeFromParents",
    "treeFromPaths",
    "moveNode",
    "isDescendant",
  ],
} as const satisfies Item;
