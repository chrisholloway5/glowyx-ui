"use client";

import { TreeItem, TreeItemLabel, TreeItemToggle, type TreeNode, TreeView } from "glowyx-ui";

const topics: TreeNode<{ questions: number }>[] = [
  {
    id: "orders",
    label: "Orders",
    data: { questions: 34 },
    children: [
      { id: "delivery", label: "Delivery", data: { questions: 21 } },
      { id: "returns", label: "Sending something back", data: { questions: 13 } },
    ],
  },
  {
    id: "account",
    label: "Your account",
    data: { questions: 12 },
    children: [
      { id: "password", label: "Password", data: { questions: 5 } },
      { id: "address", label: "Name and address", data: { questions: 7 } },
    ],
  },
  { id: "shops", label: "Our shops", data: { questions: 4 } },
];

export default function TreeViewOwnRows() {
  return (
    <TreeView
      label="Topics"
      nodes={topics}
      defaultExpanded={["orders"]}
      selectionMode="single"
      size="lg"
      renderItem={(row) => (
        <TreeItem render={<a href={`#${row.id}`} />}>
          <TreeItemToggle />
          <TreeItemLabel />
          <span className="text-muted-foreground tabular-nums">
            {row.node.data?.questions}
            <span className="sr-only"> questions</span>
          </span>
        </TreeItem>
      )}
      className="w-full max-w-sm"
    />
  );
}
