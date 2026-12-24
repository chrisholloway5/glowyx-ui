// The grid of a radar chart with names of every length, in cards of the widths that polar-grid.spec.ts measures.
import { createRoot } from "react-dom/client";
import { PolarGrid } from "../../src/components/charts/polar-grid.js";

const around = (labels: string[]) =>
  labels.map((label, i) => ({ label, angle: (i * 360) / labels.length }));

const names = {
  long: around([
    "A name that goes on for quite some time",
    "Donaudampfschifffahrt",
    "お客様の満足度",
    "WWWW MMMM",
    "Net new customers",
    "Accessibility",
    "Verfügbarkeitsanforderungen",
  ]),
  short: around(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]),
};

function App() {
  return (
    <main>
      {[240, 288, 319, 321, 400, 700].map((width) =>
        (["long", "short"] as const).map((kind) => (
          <div key={`${kind}-${width}`} data-testid={`${kind}-${width}`} style={{ width }}>
            <PolarGrid slot="plot" axes={names[kind]} rings={[{ fraction: 1, text: "100" }]} />
          </div>
        )),
      )}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
