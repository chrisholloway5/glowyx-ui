// Plans to drag, one as a line and one as bars, on a page that is long enough to scroll.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { EditableChart } from "../../src/components/charts/editable-chart.js";

const rows = [
  { month: "Jan", plan: 40 },
  { month: "Feb", plan: 60 },
  { month: "Mar", plan: 20 },
  { month: "Apr", plan: 80 },
];

function App() {
  const [saved, setSaved] = useState("nothing");
  const shared = {
    data: rows,
    index: "month",
    valueKey: "plan",
    locale: "en-US",
    onValueCommitted: (value: readonly (number | null)[]) => setSaved(value.join(" ")),
  } as const;
  return (
    <main style={{ maxWidth: 480, height: 3000 }}>
      <EditableChart {...shared} label="Line" />
      <EditableChart {...shared} label="Bars" variant="bar" max={100} keepTotal locked={["Mar"]} />
      <output data-testid="saved">{saved}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
