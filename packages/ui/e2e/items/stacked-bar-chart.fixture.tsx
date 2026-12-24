// Three charts for stacked-bar-chart.spec.ts: a tiny part, shares, and answers on a scale.
import { createRoot } from "react-dom/client";
import { StackedBarChart } from "../../src/components/charts/stacked-bar-chart.js";

const data = [
  { name: "One", low: 1, mid: 400, high: 599 },
  { name: "Two", low: 300, mid: 400, high: 300 },
];
const series = [
  { key: "low", label: "Low" },
  { key: "mid", label: "Mid" },
  { key: "high", label: "High" },
] as const;
const shared = { data, index: "name", series, locale: "en-US", animate: "none" } as const;

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div>
      <StackedBarChart {...shared} label="Sums" />
      <StackedBarChart {...shared} label="Shares" layout="percent" orientation="horizontal" />
      <StackedBarChart
        {...shared}
        label="Scale"
        layout="diverging"
        neutral="mid"
        orientation="horizontal"
      />
    </div>,
  );
