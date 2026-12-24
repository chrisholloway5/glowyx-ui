"use client";

import { Input, SortableTree, type SortableTreeNode } from "glowyx-ui";
import { useState } from "react";

interface Category extends SortableTreeNode {
  label: string;
  children?: readonly Category[];
}

const start: Category[] = [
  {
    id: "1",
    label: "Garden",
    children: [
      { id: "2", label: "Tools" },
      { id: "3", label: "Seeds", children: [{ id: "4", label: "Vegetables" }] },
    ],
  },
  { id: "5", label: "Kitchen", children: [{ id: "6", label: "Pans" }] },
  { id: "7", label: "Lighting" },
];

const rename = (nodes: readonly Category[], id: string, label: string): Category[] =>
  nodes.map((node) => ({
    ...node,
    ...(node.id === id && { label }),
    ...(node.children && { children: rename(node.children, id, label) }),
  }));

export default function SortableTreeWithFields() {
  const [categories, setCategories] = useState(start);
  return (
    <SortableTree
      label="Categories"
      value={categories}
      onValueChange={setCategories}
      variant="separated"
      collapsible
      className="max-w-md"
    >
      {(category) => (
        <Input
          size="sm"
          aria-label="Name of the category"
          value={category.label}
          onChange={(event) => setCategories(rename(categories, category.id, event.target.value))}
        />
      )}
    </SortableTree>
  );
}
