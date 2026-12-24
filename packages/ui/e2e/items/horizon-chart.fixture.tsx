// Forty rows in a box that scrolls, for horizon-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { ChartZoom } from "../../src/components/charts/chart-zoom.js";
import { HorizonChart } from "../../src/components/charts/horizon-chart.js";

const series = Array.from({ length: 40 }, (_, i) => ({ key: `s${i}`, label: `Server ${i + 1}` }));
const data = Array.from({ length: 48 }, (_, hour) => ({
  hour: String(hour),
  ...Object.fromEntries(series.map(({ key }, i) => [key, (hour * 7 + i * 13) % 97])),
})) as ({ hour: string } & Record<string, number>)[];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div data-testid="box" style={{ height: 300, overflowY: "auto" }}>
      <HorizonChart data={data} index="hour" series={series} label="Load" locale="en-US">
        <ChartZoom />
      </HorizonChart>
    </div>,
  );
