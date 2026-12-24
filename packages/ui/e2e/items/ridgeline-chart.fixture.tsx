// Charts with rows of their own height, for ridgeline-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { RidgelineChart } from "../../src/components/charts/ridgeline-chart.js";

const rowsOf = (count: number) =>
  Array.from({ length: count * 20 }, (_, i) => ({
    month: `Month ${(i % count) + 1}`,
    degrees: 20 + 8 * Math.sin(i * 7.1),
  }));

function App() {
  return (
    <>
      <RidgelineChart
        data={rowsOf(4)}
        index="month"
        valueKey="degrees"
        label="Four"
        locale="en-US"
      />
      <RidgelineChart
        data={rowsOf(40)}
        index="month"
        valueKey="degrees"
        label="Forty"
        locale="en-US"
      />
      <RidgelineChart
        data={rowsOf(40)}
        index="month"
        valueKey="degrees"
        style={{ height: 320 }}
        label="Held"
        locale="en-US"
      />
      <RidgelineChart
        data={rowsOf(1).map((row) => ({ ...row, degrees: row.degrees - 60 }))}
        index="month"
        valueKey="degrees"
        label="Frost"
        locale="en-US"
      />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
