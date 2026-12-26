"use client";

import { type TreeNode, TreeView } from "glowyx-ui";
import { useRef, useState } from "react";

const regions: TreeNode[] = [
  { id: "north", label: "North", hasChildren: true },
  { id: "coast", label: "Coast (fails once)", hasChildren: true },
  { id: "islands", label: "Islands", hasChildren: true },
];
const stations: Record<string, string[]> = {
  north: ["Alder Hill", "Birch Moor", "Cold Spring"],
  coast: ["Dune End", "East Pier"],
  islands: ["Far Light", "Gull Rock"],
};

export default function TreeViewLoadedLater() {
  const [nodes, setNodes] = useState(regions);
  const failed = useRef(false);

  /** A pretend server. Yours answers with the children of one node. */
  async function loadChildren({ id }: TreeNode) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (id === "coast" && !failed.current) {
      failed.current = true;
      throw new Error("The server didn't answer.");
    }
    const children = (stations[id] ?? []).map((label) => ({ id: label, label }));
    setNodes((now) => now.map((node) => (node.id === id ? { ...node, children } : node)));
  }

  return (
    <TreeView
      label="Weather stations"
      nodes={nodes}
      loadChildren={loadChildren}
      className="min-h-64 w-full max-w-xs"
    />
  );
}
