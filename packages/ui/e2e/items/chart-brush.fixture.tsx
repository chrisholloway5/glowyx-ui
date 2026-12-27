// A chart from 0 to 100 with a brush under it, on a page that scrolls, and the part that shows in writing.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AreaChart } from "../../src/components/charts/area-chart.js";
import { ChartBrush } from "../../src/components/charts/chart-brush.js";

const rows = Array.from({ length: 101 }, (_, at) => ({ at, load: 40 + ((at * 7) % 30) }));

function App() {
  const [range, setRange] = useState<readonly [number, number] | null>([40, 60]);
  return (
    <main style={{ height: 3000, padding: 40 }}>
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
        <ChartBrush />
      </AreaChart>
      <button type="button" onClick={() => setRange([49, 51])}>
        Narrow
      </button>
      <output data-testid="range">{JSON.stringify(range)}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
