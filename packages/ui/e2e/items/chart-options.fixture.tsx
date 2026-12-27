// The row at a width that a button can change.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ChartOptions } from "../../src/components/charts/chart-options.js";

const options = [
  {
    id: "period",
    label: "Period",
    kind: "period" as const,
    priority: 3,
    choices: [
      { value: "month", label: "This month" },
      { value: "year", label: "This year" },
    ],
  },
  { id: "compare", label: "Compare with last year", kind: "toggle" as const },
];

function App() {
  const [width, setWidth] = useState(600);
  return (
    <main style={{ padding: 16 }}>
      <div style={{ width }}>
        <ChartOptions options={options} label="Sales" locale="en-US" />
      </div>
      <button type="button" onClick={() => setTimeout(() => setWidth(220), 300)}>
        Narrow
      </button>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
