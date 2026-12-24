// Charts whose tooltips have long values beside long names, for range-area-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { BarChart } from "../../src/components/charts/bar-chart.js";
import { DifferenceChart } from "../../src/components/charts/difference-chart.js";
import { RangeAreaChart } from "../../src/components/charts/range-area-chart.js";

const data = [
  { month: "Jan", low: 5.7, high: 8.6, weight: 6.5, revenue: 184_000, before: 162_000 },
  { month: "Feb", low: 6.4, high: 9.7, weight: 7.3, revenue: 176_000, before: 208_000 },
];
const euros = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const shared = { data, index: "month", locale: "en-US", animate: "none" } as const;

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <RangeAreaChart
        {...shared}
        ranges={[{ key: "most", label: "94 of 100 children", low: "low", high: "high" }]}
        line={{ key: "weight", label: "Mia" }}
        format={{ style: "unit", unit: "kilogram" }}
        label="Weight"
      />
      <BarChart
        {...shared}
        series={[{ key: "revenue", label: "This year" }]}
        compareKey="before"
        compareLabel="Last year"
        format={euros}
        label="Revenue"
      />
      <DifferenceChart
        {...shared}
        first={{ key: "revenue", label: "This year" }}
        second={{ key: "before", label: "Last year" }}
        belowLabel="Less than before"
        format={euros}
        label="Difference"
      />
    </>,
  );
