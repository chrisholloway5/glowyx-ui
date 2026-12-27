"use client";

import { type TreeNode, TreeView } from "glowyx-ui";
import { FolderIcon, FolderOpenIcon, TagIcon } from "lucide-react";
import { useState } from "react";

const categories: TreeNode[] = [
  {
    id: "kitchen",
    label: "Kitchen",
    children: [
      {
        id: "cooking",
        label: "Cooking",
        children: [
          { id: "pans", label: "Pans" },
          { id: "pots", label: "Pots and lids" },
          { id: "knives", label: "Knives" },
        ],
      },
      { id: "table", label: "On the table" },
      { id: "storage", label: "Jars and boxes" },
    ],
  },
  {
    id: "garden",
    label: "Garden",
    children: [
      { id: "tools", label: "Tools" },
      { id: "seeds", label: "Seeds and bulbs" },
    ],
  },
  { id: "gifts", label: "Gift cards" },
];

export default function TreeViewBasic() {
  const [chosen, setChosen] = useState(["pans"]);

  return (
    <TreeView
      label="Categories"
      nodes={categories}
      defaultExpanded={["kitchen", "cooking"]}
      selectionMode="single"
      selected={chosen}
      onSelectedChange={setChosen}
      guides
      icon={(node, { isOpen }) =>
        !node.children ? <TagIcon /> : isOpen ? <FolderOpenIcon /> : <FolderIcon />
      }
      className="min-h-80 w-full max-w-xs"
    />
  );
}
