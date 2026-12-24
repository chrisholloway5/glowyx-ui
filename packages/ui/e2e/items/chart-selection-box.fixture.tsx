// A chart on a page that scrolls, for what chart-selection-box.spec.ts does with a mouse and a finger.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChartFrame, ChartPlot } from "../../src/components/charts/chart-frame.js";
import { ChartPoints } from "../../src/components/charts/chart-points.js";
import { ChartSelectionBox } from "../../src/components/charts/chart-selection-box.js";
import { useChartFrame } from "../../src/hooks/chart-context.js";

const rows = [0, 20, 40, 60, 80, 100].map((at) => ({ at, value: at }));

function Dots() {
  const { visible, point, values } = useChartFrame();
  return (
    <ChartPoints
      points={visible.map((row) => ({
        id: String(row),
        ...point(row, values[0]?.[row] ?? 0),
        series: 0,
      }))}
    />
  );
}

function App() {
  const [found, setFound] = useState<number[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <main style={{ paddingBottom: 2000 }}>
      <ChartFrame
        data={rows}
        index="at"
        indexScale="number"
        series={[{ key: "value", label: "Value" }]}
        value={picked}
        onValueChange={setPicked}
        label="Points"
        locale="en-US"
      >
        <ChartPlot>
          <Dots />
        </ChartPlot>
        <ChartSelectionBox onBoxedChange={(_, inside) => setFound(inside)} />
      </ChartFrame>
      <output data-testid="rows">{found.join()}</output>
      <output data-testid="picked">{picked ?? "none"}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
