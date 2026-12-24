// A horizontal chart with short names and a number at each bar, for bar-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { BarChart } from "../../src/components/charts/bar-chart.js";

const data = [
  { day: "Mon", orders: 48_200 },
  { day: "Tue", orders: 51_900 },
  { day: "Wed", orders: 100 },
];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <BarChart
      data={data}
      index="day"
      series={[{ key: "orders", label: "Orders" }]}
      label="Orders by day"
      orientation="horizontal"
      labels="outside"
      locale="en-US"
      animate="none"
    />,
  );
