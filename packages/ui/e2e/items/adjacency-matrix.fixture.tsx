// A network that is larger than its place, for adjacency-matrix.spec.ts.
import { createRoot } from "react-dom/client";
import { AdjacencyMatrix } from "../../src/components/charts/adjacency-matrix.js";

const nodes = Array.from({ length: 40 }, (_, i) => ({ id: `Node ${i + 1}` }));
const links = nodes.map(({ id }, i) => ({
  source: id,
  target: `Node ${((i * 7) % 40) + 1}`,
  value: (i % 5) + 1,
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <AdjacencyMatrix nodes={nodes} links={links} label="Calls" locale="en-US" />
  </main>,
);
