"use client";

import { SearchField, TreeView, treeFromPaths } from "glowyx-ui";
import { FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";
import { useState } from "react";

const papers = treeFromPaths([
  "House/Purchase/Contract.pdf",
  "House/Purchase/Survey of the roof.pdf",
  "House/Insurance/Policy 2026.pdf",
  "House/Insurance/Photos of the roof.zip",
  "Car/Papers/Registration.pdf",
  "Car/Papers/Insurance card.pdf",
  "Car/Garage/Tyres, March.pdf",
  "Café receipts/January.pdf",
  "Café receipts/February.pdf",
  "Tax/2025/Statement.pdf",
  "Tax/2025/Receipts.zip",
  "Tax/2024/Statement.pdf",
]);

export default function TreeViewSearch() {
  const [search, setSearch] = useState("roof");

  return (
    <div className="flex w-full max-w-sm flex-col gap-2 rounded-lg border border-border bg-card p-2 text-card-foreground">
      <SearchField
        aria-label="Search papers"
        placeholder="e.g. insurance"
        value={search}
        onValueChange={setSearch}
      />
      <TreeView
        label="Papers"
        nodes={papers}
        search={search}
        icon={(node, { isOpen }) =>
          !node.children ? <FileIcon /> : isOpen ? <FolderOpenIcon /> : <FolderIcon />
        }
        className="h-72"
      />
    </div>
  );
}
