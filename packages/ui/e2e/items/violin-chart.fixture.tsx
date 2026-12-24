// Charts in places of different widths, for violin-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { ViolinChart } from "../../src/components/charts/violin-chart.js";

const rowsOf = (count: number) =>
  Array.from({ length: count * 20 }, (_, i) => ({
    team: `T${i % count}`,
    hours: 20 + 8 * Math.sin(i * 7.1),
    half: Math.floor(i / count) % 2 ? "new" : "old",
  }));

function App() {
  return (
    <>
      <ViolinChart data={rowsOf(4)} index="team" valueKey="hours" half label="Few" locale="en-US" />
      <ViolinChart
        data={rowsOf(18)}
        index="team"
        valueKey="hours"
        half
        label="Some"
        locale="en-US"
      />
      <ViolinChart
        data={rowsOf(40)}
        index="team"
        valueKey="hours"
        half
        label="Many"
        locale="en-US"
      />
      <ViolinChart
        data={rowsOf(3)}
        index="team"
        valueKey="hours"
        split={{
          key: "half",
          series: [
            { key: "old", label: "Before the move" },
            { key: "new", label: "After the move" },
          ],
        }}
        orientation="horizontal"
        label="Halves"
        locale="en-US"
      />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
