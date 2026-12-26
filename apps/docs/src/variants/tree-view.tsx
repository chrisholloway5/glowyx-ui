"use client";

import { type TreeNode, TreeView } from "glowyx-ui";
import { FileIcon, FolderIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type treeView from "../content/items/tree-view.ts";

const ready: TreeNode[] = [
  {
    id: "house",
    label: "House",
    children: [
      { id: "contract", label: "Contract" },
      { id: "policy", label: "Policy" },
    ],
  },
  { id: "car", label: "Car", children: [{ id: "tyres", label: "Tyres" }] },
];
const coming: TreeNode[] = [
  { id: "house", label: "House", hasChildren: true },
  { id: "car", label: "Car" },
];
const never = () => new Promise(() => {});
const fails = () => Promise.reject(new Error("The server didn't answer."));

export default function TreeViewVariant({
  selection,
  size,
  guides,
  icons,
  state,
}: CombinationOf<typeof treeView>) {
  return (
    <TreeView
      // A branch fails only once it has been asked for, so the first picture of both is the same.
      label={state === "failed-branch" ? "Papers that can't be loaded" : "Papers"}
      nodes={state === "ready" ? ready : coming}
      defaultExpanded={["house"]}
      defaultSelected={state === "ready" ? ["contract"] : ["car"]}
      selectionMode={selection}
      loadChildren={state === "ready" ? undefined : state === "failed-branch" ? fails : never}
      size={size}
      guides={guides === "on"}
      icon={
        icons === "on"
          ? (node) => (node.id === "contract" ? <FileIcon /> : <FolderIcon />)
          : undefined
      }
      className="w-56"
    />
  );
}
