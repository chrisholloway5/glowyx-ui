"use client";

import { type TreeNode, useTree, useVirtualRows } from "glowyx-ui";
import { ChevronRightIcon } from "lucide-react";
import { useRef } from "react";

/** 40 shelves with 50 boxes each. */
const shelves: TreeNode[] = Array.from({ length: 40 }, (_, shelf) => ({
  id: `shelf-${shelf + 1}`,
  label: `Shelf ${shelf + 1}`,
  children: Array.from({ length: 50 }, (_, box) => ({
    id: `box-${shelf + 1}-${box + 1}`,
    label: `Box ${shelf + 1}.${box + 1}`,
  })),
}));

export default function UseTreeLong() {
  const box = useRef<HTMLDivElement>(null);
  const { rows, treeProps, rowProps } = useTree({
    nodes: shelves,
    defaultExpanded: true,
    selectionMode: "multiple",
  });
  const { items, before, after } = useVirtualRows({
    count: rows.length,
    getKey: (index) => rows[index]?.id ?? index,
    estimate: 32,
    scroller: box,
    // The row that has the focus stays in the page, or its keys would go with it.
    keep: [rows.findIndex((row) => row.isTabStop)],
  });

  return (
    <div
      ref={box}
      className="h-72 w-full max-w-xs overflow-y-auto rounded-lg border border-border bg-card p-1 text-card-foreground text-sm"
    >
      <ul
        {...treeProps}
        aria-label="Archive"
        className="select-none"
        style={{ paddingTop: before, paddingBottom: after }}
      >
        {items.map(({ index, key, gap, measure }) => {
          const row = rows[index];
          return (
            row && (
              <li
                key={key}
                ref={measure}
                {...rowProps(row)}
                style={{ marginTop: gap }}
                className={`flex h-8 cursor-default items-center gap-2 rounded-md pe-2 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset data-selected:bg-accent data-selected:text-accent-foreground ${row.hasChildren ? "ps-2 font-medium" : "ps-8"}`}
              >
                {row.hasChildren && (
                  <ChevronRightIcon
                    aria-hidden="true"
                    className={`size-4 ${row.isOpen ? "rotate-90" : "rtl:rotate-180"}`}
                  />
                )}
                {row.label}
              </li>
            )
          );
        })}
      </ul>
    </div>
  );
}
