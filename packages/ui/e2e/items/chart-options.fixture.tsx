// The row at a width that a button can change.
import { useEffect, useState } from "react";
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
  // A test sets a width while a popup is open and the button out of reach.
  useEffect(() => {
    const take = (event: Event) => setWidth((event as CustomEvent<number>).detail);
    addEventListener("width", take);
    return () => removeEventListener("width", take);
  }, []);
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
