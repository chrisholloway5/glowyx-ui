// One chart of ten years, narrow, and small ones with the legend in each place.
import { createRoot } from "react-dom/client";
import { UsualRangeChart } from "../../src/components/charts/usual-range-chart.js";

const data = Array.from({ length: 10 * 365 + 130 }, (_, i) => ({
  date: new Date(Date.UTC(2017, 0, 1 + i)).toISOString().slice(0, 10),
  value: 200 + 100 * Math.sin((i / 365) * 2 * Math.PI) + ((i * 61) % 47),
}));

const shared = { data, valueLabel: "Visitors", locale: "en-US" } as const;

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ width: 288, padding: 16 }}>
      <UsualRangeChart {...shared} label="Visitors" />
      <UsualRangeChart {...shared} label="Above" size="sm" />
      <UsualRangeChart {...shared} label="Beside" size="sm" legendPlacement="end" />
      <UsualRangeChart {...shared} label="None" size="sm" legend={false} />
      <div style={{ width: 600 }}>
        <UsualRangeChart {...shared} label="Beside, wide" size="sm" legendPlacement="end" />
        <UsualRangeChart {...shared} label="High" className="h-96" />
      </div>
    </main>,
  );
}
