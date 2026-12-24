// Arc diagrams in cards of several widths and both ways round, for arc-diagram.spec.ts.
import { createRoot } from "react-dom/client";
import { ArcDiagram } from "../../src/components/charts/arc-diagram.js";

const names = [
  "Ada",
  "Department of transport",
  "Celia",
  "Dimitri",
  "Verfügbarkeitsanforderungen",
  "Fritz",
  "Government communications",
  "Hanna",
  "Ivo",
  "Jana",
  "Kai",
  "Lea",
];
const nodes = names.map((name, i) => ({ id: `n${i}`, name }));
const links = names.flatMap((_, i) =>
  [1, 4, 11]
    .filter((step) => i + step < names.length)
    .map((step) => ({ source: `n${i}`, target: `n${i + step}` })),
);

function App() {
  return (
    <main>
      {[280, 390, 560, 900].map((width) => (
        <div key={width} style={{ width, marginBottom: 40 }}>
          <ArcDiagram nodes={nodes} links={links} label={`Turning ${width}`} />
        </div>
      ))}
      {[280, 390].map((width) => (
        <div key={width} style={{ width, marginBottom: 40 }}>
          <ArcDiagram
            nodes={nodes}
            links={links}
            orientation="horizontal"
            label={`Lying ${width}`}
          />
        </div>
      ))}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
