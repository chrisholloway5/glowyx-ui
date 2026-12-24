// Two charts for mirror-bar-chart.spec.ts: with the names between the sides, and before them.
import { createRoot } from "react-dom/client";
import { MirrorBarChart } from "../../src/components/charts/mirror-bar-chart.js";

const data = [
  { age: "60 and over", women: 0, men: 30 },
  { age: "20 to 59", women: 600, men: 60 },
  { age: "0 to 19", women: 300, men: 300 },
];
const sides = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
] as const;
const shared = { data, index: "age", sides, labels: "values", animate: "none" } as const;

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div>
      <MirrorBarChart {...shared} label="Middle" locale="en-US" />
      <MirrorBarChart {...shared} label="Start" locale="en-US" names="start" />
    </div>,
  );
