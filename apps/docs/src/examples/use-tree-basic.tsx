"use client";

import { type TreeNode, useTree } from "glowyx-ui";
import { ChevronRightIcon, FileTextIcon, FolderIcon } from "lucide-react";

const files: TreeNode[] = [
  {
    id: "trips",
    label: "Trips",
    children: [
      {
        id: "norway",
        label: "Norway",
        children: [
          { id: "route", label: "Route along the coast" },
          { id: "packing", label: "Packing list" },
        ],
      },
      { id: "portugal", label: "Portugal", children: [{ id: "trains", label: "Night trains" }] },
    ],
  },
  { id: "recipes", label: "Recipes", children: [{ id: "bread", label: "Rye bread" }] },
  { id: "letters", label: "Letters" },
];

export default function UseTreeBasic() {
  const { rows, treeProps, rowProps, toggleProps } = useTree({
    nodes: files,
    defaultExpanded: ["trips", "norway"],
    defaultSelected: ["packing"],
    selectionMode: "single",
  });

  return (
    <ul {...treeProps} aria-label="Notes" className="w-full max-w-xs select-none p-1 text-sm">
      {rows.map((row) => (
        <li
          key={row.id}
          {...rowProps(row)}
          style={{ paddingInlineStart: `${row.level * 1.25 - 1}rem` }}
          className="flex min-h-8 cursor-default items-center gap-1.5 rounded-md pe-2 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring data-selected:bg-accent data-selected:text-accent-foreground forced-colors:data-selected:outline-1"
        >
          <span {...toggleProps(row)} className="grid size-6 shrink-0 place-items-center">
            {row.hasChildren && (
              <ChevronRightIcon
                className={`size-4 ${row.isOpen ? "rotate-90" : "rtl:rotate-180"}`}
              />
            )}
          </span>
          {row.hasChildren ? (
            <FolderIcon aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <FileTextIcon aria-hidden="true" className="size-4 shrink-0" />
          )}
          <span className="min-w-0 wrap-anywhere">{row.label}</span>
        </li>
      ))}
    </ul>
  );
}
