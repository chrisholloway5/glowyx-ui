// Trees to arrange, for sortable-tree.spec.ts.
import { SortableTree, type SortableTreeNode, type SortableTreeProps } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    /** Every tree that was given, such as "a(a1 a2) b". */
    trees: string[];
  }
}
window.trees = [];

const write = (nodes: readonly SortableTreeNode[]): string =>
  nodes.map(({ id, children }) => (children?.length ? `${id}(${write(children)})` : id)).join(" ");

const start = [
  { id: "a", children: [{ id: "a1" }, { id: "a2" }] },
  { id: "b" },
  { id: "c", children: [{ id: "c1" }] },
  { id: "d" },
];
const many = Array.from({ length: 20 }, (_, index) => ({ id: `m${index}` }));

function Tree(props: Partial<SortableTreeProps>) {
  return (
    <SortableTree
      label="Letters"
      defaultValue={start}
      onValueChange={(nodes) => window.trees.push(write(nodes))}
      {...props}
    >
      {({ id }) => (
        <>
          <span style={{ height: id === "c" ? 60 : 24 }}>{id}</span>
          <input aria-label={`Note on ${id}`} style={{ width: 80 }} />
        </>
      )}
    </SortableTree>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 40, maxWidth: 420, marginBottom: 800 }}>
      <section data-testid="plain">
        <Tree />
      </section>
      <section data-testid="cards" dir="rtl">
        <Tree variant="separated" collapsible />
      </section>
      <section data-testid="long">
        <Tree handle="item" defaultValue={many} style={{ maxHeight: 200, overflowY: "auto" }} />
      </section>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
