// Legends with numbers of every length, in cards of the widths that chart-scale-legend.spec.ts measures.
import { createRoot } from "react-dom/client";
import { ChartScaleLegend } from "../../src/components/charts/chart-scale-legend.js";
import { colorSteps } from "../../src/lib/chart-color-scale.js";

const plain = new Intl.NumberFormat("en-US");
const scales = {
  counts: colorSteps([0, 100]),
  long: colorSteps([1_000_000, 98_765_432]),
  seven: colorSteps([-70, 70], { type: "diverging", steps: 7 }),
  tenths: colorSteps([0, 1], { steps: 7 }),
  open: colorSteps([15], { thresholds: [1000, 2000, 3000] }),
};

function App() {
  return (
    <main>
      {[120, 180, 240, 500].map((width) =>
        Object.entries(scales).map(([name, scale]) => (
          <div key={`${name}-${width}`} data-testid={`${name}-${width}`} style={{ width }}>
            <ChartScaleLegend slot="legend" scale={scale} format={plain.format} noValue />
          </div>
        )),
      )}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
