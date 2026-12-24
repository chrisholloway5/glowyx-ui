"use client";

import { Button, type TreeNode, useTree } from "glowyx-ui";
import { CheckIcon, ChevronRightIcon, MinusIcon } from "lucide-react";
import { useState } from "react";

const rights: TreeNode[] = [
  {
    id: "orders",
    label: "Orders",
    children: [
      { id: "orders.read", label: "See orders", disabled: true },
      { id: "orders.edit", label: "Change orders" },
      { id: "orders.refund", label: "Give money back" },
    ],
  },
  {
    id: "stock",
    label: "Stock",
    children: [
      { id: "stock.read", label: "See the stock" },
      { id: "stock.count", label: "Enter a count" },
    ],
  },
];

export default function UseTreeTicks() {
  const [allowed, setAllowed] = useState(["orders.read", "orders.edit"]);
  const { rows, treeProps, rowProps, toggleProps, expandAll, collapseAll } = useTree({
    nodes: rights,
    defaultExpanded: true,
    selectionMode: "checkbox",
    selected: allowed,
    onSelectedChange: setAllowed,
  });

  return (
    <div className="grid w-full max-w-xs gap-2 text-sm">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={expandAll}>
          Open all
        </Button>
        <Button variant="outline" size="sm" onClick={collapseAll}>
          Close all
        </Button>
      </div>
      <ul {...treeProps} aria-label="What a colleague may do" className="select-none p-1">
        {rows.map((row) => (
          <li
            key={row.id}
            {...rowProps(row)}
            style={{ paddingInlineStart: `${row.level * 1.5 - 1.5}rem` }}
            className="group/row flex min-h-9 cursor-default items-center gap-2 rounded-md pe-2 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring data-disabled:text-muted-foreground"
          >
            <span {...toggleProps(row)} className="grid size-6 shrink-0 place-items-center">
              {row.hasChildren && (
                <ChevronRightIcon
                  className={`size-4 ${row.isOpen ? "rotate-90" : "rtl:rotate-180"}`}
                />
              )}
            </span>
            {/* A picture of the tick: the row itself is what a screen reader takes for a checkbox. */}
            <span
              aria-hidden="true"
              className="grid size-4 shrink-0 place-items-center rounded-[min(calc(var(--radius)/3),0.375rem)] border border-input group-data-checked/row:border-primary group-data-indeterminate/row:border-primary group-data-checked/row:bg-primary group-data-indeterminate/row:bg-primary group-data-disabled/row:opacity-60 text-primary-foreground forced-colors:text-[CanvasText]"
            >
              {row.checked === true && <CheckIcon className="size-3" strokeWidth={3} />}
              {row.checked === "mixed" && <MinusIcon className="size-3" strokeWidth={3} />}
            </span>
            <span className="min-w-0 wrap-anywhere">{row.label}</span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground">
        {allowed.length} of 5 rights. Seeing orders is part of every account.
      </p>
    </div>
  );
}
