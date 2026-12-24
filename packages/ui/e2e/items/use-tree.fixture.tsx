// A tree whose rows can be deleted, and a long one that draws only what is near, for use-tree.spec.ts.
import { type TreeNode, useTree, useVirtualRows } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const beds: TreeNode[] = [
  {
    id: "fruit",
    label: "Fruit",
    children: ["Apple", "Berry", "Cherry"].map((label) => ({ id: label, label })),
  },
  { id: "herbs", label: "Herbs" },
];

const without = (nodes: readonly TreeNode[], id: string): TreeNode[] =>
  nodes
    .filter((node) => node.id !== id)
    .map((node) => (node.children ? { ...node, children: without(node.children, id) } : node));

function Short() {
  const [nodes, setNodes] = useState(beds);
  const { rows, treeProps, rowProps, toggleProps } = useTree({
    nodes,
    defaultExpanded: true,
    selectionMode: "multiple",
  });
  return (
    <ul {...treeProps} aria-label="Garden" style={{ userSelect: "none" }}>
      {rows.map((row) => (
        <li key={row.id} {...rowProps(row)} style={{ paddingInlineStart: row.level * 16 }}>
          <span {...toggleProps(row)}>{row.hasChildren ? "> " : ""}</span>
          {row.label}{" "}
          <button
            type="button"
            tabIndex={row.isTabStop ? 0 : -1}
            onClick={() => setNodes((now) => without(now, row.id))}
          >
            Delete {row.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

const shelves: TreeNode[] = Array.from({ length: 40 }, (_, shelf) => ({
  id: `s${shelf}`,
  label: `Shelf ${shelf}`,
  children: Array.from({ length: 50 }, (_, box) => ({
    id: `b${shelf}.${box}`,
    label: `Box ${shelf}.${box}`,
  })),
}));

function Long() {
  const box = useRef<HTMLDivElement>(null);
  const { rows, treeProps, rowProps, reveal } = useTree({
    nodes: shelves,
    defaultExpanded: ["s0"],
  });
  const { items, before, after } = useVirtualRows({
    count: rows.length,
    getKey: (index) => rows[index]?.id ?? index,
    estimate: 30,
    scroller: box,
    keep: [rows.findIndex((row) => row.isTabStop)],
  });
  return (
    <>
      <button type="button" onClick={() => reveal("b30.20", { focus: true })}>
        Go to box 30.20
      </button>
      <div ref={box} style={{ height: 300, overflowY: "auto" }}>
        <ul
          {...treeProps}
          aria-label="Archive"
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
                  style={{ height: 30, marginTop: gap }}
                >
                  {row.label}
                </li>
              )
            );
          })}
        </ul>
      </div>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Short />
    <Long />
  </>,
);
