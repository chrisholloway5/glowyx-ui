// A table that is wider than a phone, for chart-table.spec.ts.
import { createRoot } from "react-dom/client";
import { ChartTable } from "../../src/components/charts/chart-table.js";

const quarters = ["one", "two", "three", "four", "five", "six"] as const;
const data = ["Harbour", "Old Town", "Airport"].map((branch, i) => ({
  branch,
  ...(Object.fromEntries(quarters.map((key, n) => [key, (i + 1) * 123_456 * (n + 1)])) as Record<
    (typeof quarters)[number],
    number
  >),
}));

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <ChartTable
      data={data}
      index="branch"
      series={quarters.map((key) => ({ key, label: `Quarter ${key}` }))}
      label="Visits by quarter"
      locale="en-US"
    />,
  );
