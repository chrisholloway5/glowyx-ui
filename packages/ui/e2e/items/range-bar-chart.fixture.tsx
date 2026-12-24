// The texts at the ends of level bars for range-bar-chart.spec.ts, which measures them.
import { createRoot } from "react-dom/client";
import { RangeBarChart } from "../../src/components/charts/range-bar-chart.js";

const rows = [
  // At the left end of the axis, at the right one, across all of it, and too short for a text.
  { name: "Left", from: 1000, to: 6000 },
  { name: "Right", from: 5000, to: 9900 },
  { name: "Across", from: 1000, to: 9900 },
  { name: "Middle", from: 5000, to: 5100 },
  { name: "Dot", from: 5000, to: 5000 },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <RangeBarChart
    data={rows}
    index="name"
    lowKey="from"
    highKey="to"
    min={0}
    max={10000}
    label="Ranges"
    format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
    locale="en-US"
    className="w-full"
  />,
);
