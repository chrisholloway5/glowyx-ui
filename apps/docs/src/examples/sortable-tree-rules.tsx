"use client";

import { SortableTree, type SortableTreeNode } from "glowyx-ui";
import { FileTextIcon, FolderIcon } from "lucide-react";
import { useState } from "react";

interface Entry extends SortableTreeNode {
  label: string;
  isFolder?: boolean;
  children?: readonly Entry[];
}

const start: Entry[] = [
  {
    id: "contracts",
    label: "Contracts",
    isFolder: true,
    children: [
      { id: "lease", label: "Lease.pdf" },
      { id: "insurance", label: "Insurance.pdf" },
    ],
  },
  {
    id: "invoices",
    label: "Invoices",
    isFolder: true,
    children: [{ id: "march", label: "March.pdf" }],
  },
  { id: "archive", label: "Archive", isFolder: true },
];

export default function SortableTreeRules() {
  const [entries, setEntries] = useState(start);
  return (
    <SortableTree
      label="Documents"
      value={entries}
      onValueChange={setEntries}
      // Files stand in a folder, and folders at the top.
      canMove={(entry, parent) => (entry.isFolder ? parent === null : parent?.isFolder === true)}
      handle="item"
      className="max-w-sm"
    >
      {(entry) => (
        <>
          {entry.isFolder ? (
            <FolderIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          ) : (
            <FileTextIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          )}
          {entry.label}
        </>
      )}
    </SortableTree>
  );
}
