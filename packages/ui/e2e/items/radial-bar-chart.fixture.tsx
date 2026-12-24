// Rings with their names where they begin: five close ones, half a turn, and some to press.
import { createRoot } from "react-dom/client";
import { RadialBarChart } from "../../src/components/charts/radial-bar-chart.js";

const browsers = [
  { name: "Chrome", visits: 620 },
  { name: "Safari", visits: 410 },
  { name: "Samsung Internet", visits: 240 },
  { name: "Firefox", visits: 1 },
  { name: "Edge", visits: 90 },
];
const visits = { key: "visits", label: "Visits" } as const;

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24, padding: 16 }}>
      <RadialBarChart data={browsers} index="name" series={visits} label="Five" locale="en-US" />
      <RadialBarChart
        data={browsers.slice(0, 3)}
        index="name"
        series={visits}
        sweep={180}
        center={{ value: "1,270", label: "visits" }}
        label="Half"
        locale="en-US"
      />
      <RadialBarChart
        data={browsers.slice(0, 3)}
        index="name"
        series={visits}
        defaultValue={null}
        label="To press"
        locale="en-US"
      />
    </main>,
  );
