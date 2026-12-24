// Charts as wide as the window, for what chart-frame.spec.ts measures.
import { createRoot } from "react-dom/client";
import { ChartFrame, ChartPlot } from "../../src/components/charts/chart-frame.js";
import { ChartEndLabels, ChartLines } from "../../src/components/charts/chart-lines.js";

const days = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    day: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
    steps: 5200 + ((i * 377) % 2900),
    goal: 6000,
  }));
const branches = [
  "Museum of Natural History",
  "Harbour",
  "Old Town Hall",
  "Airport",
  "Station North",
  "Zoo",
  "Botanical Garden",
].map((branch, i) => ({ branch, visits: 1_234_567 * (i + 1), returns: 900_000 }));

const shops = branches.map(({ branch }, i) => ({ key: `s${i}`, label: branch }));
const weeks = ["W1", "W2", "W3"].map((week, w) => ({
  week,
  ...Object.fromEntries(shops.map(({ key }, i) => [key, 40 + ((i * 7 + w * 5) % 30)])),
}));
const hours = Array.from({ length: 48 }, (_, i) => ({
  at: new Date(Date.UTC(2026, 0, 1, 12 + i)).toISOString(),
  load: 40 + ((i * 7) % 30),
}));

function App() {
  return (
    <main style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24 }}>
      <ChartFrame
        data={days(90)}
        index="day"
        indexScale="time"
        series={[
          { key: "steps", label: "Steps" },
          { key: "goal", label: "Goal" },
        ]}
        label="Days"
        locale="en-US"
      >
        <ChartPlot>
          <ChartLines />
        </ChartPlot>
      </ChartFrame>
      <ChartFrame
        data={branches}
        index="branch"
        series={[
          { key: "visits", label: "Visits" },
          { key: "returns", label: "Visitors who came back within a year" },
        ]}
        guide="both"
        axisFormat={{ notation: "standard" }}
        label="Branches"
        locale="en-US"
      >
        <ChartPlot>
          <ChartLines />
        </ChartPlot>
      </ChartFrame>
      <ChartFrame
        data={days(60)}
        index="day"
        series={[{ key: "steps", label: "Steps" }]}
        mode="band"
        rowWidth="2rem"
        label="Wide"
        locale="en-US"
      >
        <ChartPlot>
          <ChartLines />
        </ChartPlot>
      </ChartFrame>
      <ChartFrame
        data={weeks}
        index={"week" as never}
        series={shops as never}
        label="Shops"
        locale="en-US"
      >
        <ChartPlot>
          <ChartLines />
        </ChartPlot>
      </ChartFrame>
      <ChartFrame
        data={weeks}
        index={"week" as never}
        series={shops as never}
        legend={false}
        gutters={{ start: shops.map(({ label }) => label), end: shops.map(({ label }) => label) }}
        label="Named"
        locale="en-US"
      >
        <ChartPlot>
          <ChartLines />
        </ChartPlot>
        <ChartEndLabels side="start" />
        <ChartEndLabels />
      </ChartFrame>
      <ChartFrame
        data={hours}
        index="at"
        indexScale="time"
        series={[{ key: "load", label: "Load" }]}
        size="lg"
        label="Low"
        locale="en-US"
        style={{ height: 80 }}
      >
        <ChartPlot>
          <ChartLines />
        </ChartPlot>
      </ChartFrame>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
