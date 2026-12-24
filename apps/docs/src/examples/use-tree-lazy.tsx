"use client";

import { type TreeNode, useAnnounce, useTree } from "glowyx-ui";
import { ChevronRightIcon, LoaderCircleIcon } from "lucide-react";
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

export default function UseTreeLazy() {
  const [nodes, setNodes] = useState(regions);
  const failed = useRef(false);
  const { announce, region } = useAnnounce();

  /** Puts the children into the nodes. What it throws is in the row, and opening it tries again. */
  async function loadChildren({ id, label }: TreeNode) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (id === "coast" && !failed.current) {
      failed.current = true;
      announce(`${label} couldn't be loaded.`);
      throw new Error("The server didn't answer.");
    }
    const children = (stations[id] ?? []).map((label) => ({ id: label, label }));
    setNodes((now) => now.map((node) => (node.id === id ? { ...node, children } : node)));
  }

  const { rows, treeProps, rowProps } = useTree({ nodes, loadChildren });

  return (
    <div className="relative w-full max-w-xs">
      <ul {...treeProps} aria-label="Weather stations" className="select-none p-1 text-sm">
        {rows.map((row) => (
          <li
            key={row.id}
            {...rowProps(row)}
            className={`flex min-h-9 cursor-default flex-wrap items-center gap-x-2 gap-y-0.5 rounded-md px-2 py-1.5 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${row.level > 1 ? "ms-6" : ""}`}
          >
            {row.isLoading ? (
              <LoaderCircleIcon
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              row.hasChildren && (
                <ChevronRightIcon
                  aria-hidden="true"
                  className={`size-4 ${row.isOpen ? "rotate-90" : "rtl:rotate-180"}`}
                />
              )
            )}
            <span className="min-w-0 wrap-anywhere">{row.label}</span>
            {row.error !== undefined && (
              <span className="w-full ps-6 text-destructive">
                Not loaded. Open it to try again.
              </span>
            )}
          </li>
        ))}
      </ul>
      {region}
    </div>
  );
}
