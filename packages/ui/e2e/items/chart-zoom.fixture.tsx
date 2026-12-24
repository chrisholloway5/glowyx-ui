// One chart from 0 to 100 on a page that scrolls, and the part of it that shows, in writing.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AreaChart } from "../../src/components/charts/area-chart.js";
import { ChartZoom } from "../../src/components/charts/chart-zoom.js";

const rows = Array.from({ length: 101 }, (_, at) => ({ at, load: 40 + ((at * 7) % 30) }));

function App() {
  const [range, setRange] = useState<readonly [number, number] | null>(null);
  const [drag, setDrag] = useState<"pan" | "select">("pan");
  return (
    <main style={{ height: 3000 }}>
      <AreaChart
        data={rows}
        index="at"
        indexScale="number"
        series={[{ key: "load", label: "Load" }]}
        range={range}
        onRangeChange={(next) => setRange(next as readonly [number, number] | null)}
        label="Load"
        locale="en-US"
      >
        <ChartZoom drag={drag} />
      </AreaChart>
      <button type="button" onClick={() => setDrag("select")}>
        Select
      </button>
      <button type="button" onClick={() => setRange([40, 60])}>
        Middle
      </button>
      <output data-testid="range">{JSON.stringify(range)}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
