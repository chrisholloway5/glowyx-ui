// One chart of ten years, narrow.
import { createRoot } from "react-dom/client";
import { UsualRangeChart } from "../../src/components/charts/usual-range-chart.js";

const data = Array.from({ length: 10 * 365 + 130 }, (_, i) => ({
  date: new Date(Date.UTC(2017, 0, 1 + i)).toISOString().slice(0, 10),
  value: 200 + 100 * Math.sin((i / 365) * 2 * Math.PI) + ((i * 61) % 47),
}));

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ width: 288, padding: 16 }}>
      <UsualRangeChart data={data} label="Visitors" valueLabel="Visitors" locale="en-US" />
    </main>,
  );
}
