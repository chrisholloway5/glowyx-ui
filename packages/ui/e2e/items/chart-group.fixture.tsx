// Two charts whose value axes need different room, for what chart-group.spec.ts measures.
import { createRoot } from "react-dom/client";
import { AreaChart } from "../../src/components/charts/area-chart.js";
import { ChartGroup } from "../../src/components/charts/chart-group.js";

const days = Array.from({ length: 30 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  share: 20 + ((i * 7) % 60),
  visits: 1_200_000 + ((i * 377_123) % 2_900_000),
}));

function App() {
  return (
    <ChartGroup label="Shop" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <AreaChart
        data={days}
        index="day"
        indexScale="time"
        series={[{ key: "share", label: "Share" }]}
        label="Share"
        locale="en-US"
      />
      <AreaChart
        data={days}
        index="day"
        indexScale="time"
        series={[{ key: "visits", label: "Visits" }]}
        axisFormat={{ notation: "standard" }}
        label="Visits"
        locale="en-US"
      />
    </ChartGroup>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
