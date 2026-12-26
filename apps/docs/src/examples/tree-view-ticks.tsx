"use client";

import { type TreeNode, TreeView } from "glowyx-ui";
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

export default function TreeViewTicks() {
  const [allowed, setAllowed] = useState(["orders.read", "orders.edit"]);

  return (
    <div className="grid w-full max-w-xs gap-2">
      <TreeView
        label="What a colleague may do"
        nodes={rights}
        defaultExpanded
        selectionMode="checkbox"
        selected={allowed}
        onSelectedChange={setAllowed}
      />
      <p className="px-3 text-muted-foreground text-sm">
        {allowed.length} of 5 rights. Seeing orders is part of every account.
      </p>
    </div>
  );
}
