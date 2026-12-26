"use client";

import { MenuItem, MenuSeparator, type TreeNode, TreeView } from "glowyx-ui";
import { CopyIcon, FolderPlusIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";

const start: TreeNode[] = [
  {
    id: "home",
    label: "Home",
    children: [
      { id: "news", label: "News" },
      { id: "team", label: "The team" },
    ],
  },
  {
    id: "courses",
    label: "Courses",
    children: [
      { id: "wood", label: "Working with wood" },
      { id: "clay", label: "Clay for beginners" },
    ],
  },
  { id: "contact", label: "Contact" },
];

/** The tree with other nodes in the place of the one with this id. */
const replace = (
  nodes: readonly TreeNode[],
  id: string,
  make: (node: TreeNode) => TreeNode[],
): TreeNode[] =>
  nodes.flatMap((node) =>
    node.id === id
      ? make(node)
      : [node.children ? { ...node, children: replace(node.children, id, make) } : node],
  );

export default function TreeViewMenu() {
  const [pages, setPages] = useState(start);
  const [open, setOpen] = useState(["home", "courses"]);
  const added = useRef(0);

  const change = (id: string, make: (node: TreeNode, newId: string) => TreeNode[]) => {
    added.current += 1;
    setPages((now) => replace(now, id, (node) => make(node, `new-${added.current}`)));
  };

  return (
    <TreeView
      label="Pages of the site"
      nodes={pages}
      expanded={open}
      onExpandedChange={setOpen}
      selectionMode="single"
      guides
      itemMenu={({ id }) => (
        <>
          <MenuItem
            onClick={() => {
              change(id, (node, newId) => [
                { ...node, children: [...(node.children ?? []), { id: newId, label: "New page" }] },
              ]);
              setOpen((now) => [...now, id]);
            }}
          >
            <FolderPlusIcon />
            New page in it
          </MenuItem>
          <MenuItem
            onClick={() =>
              change(id, (node, newId) => [node, { id: newId, label: `Copy of ${node.label}` }])
            }
          >
            <CopyIcon />
            Copy
          </MenuItem>
          <MenuSeparator />
          <MenuItem variant="destructive" onClick={() => change(id, () => [])}>
            <Trash2Icon />
            Delete
          </MenuItem>
        </>
      )}
      className="min-h-80 w-full max-w-xs"
    />
  );
}
