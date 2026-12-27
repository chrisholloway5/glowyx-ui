// Many series behind a button, at a narrow width.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { SeriesPicker } from "../../src/components/charts/series-picker.js";

const series = Array.from({ length: 500 }, (_, i) => ({
  id: `s${i + 1}`,
  label: `Series ${i + 1}`,
  group: i < 250 ? "First half" : "Second half",
}));

function App() {
  const [max, setMax] = useState(8);
  return (
    <main style={{ width: 288, padding: 16 }}>
      <SeriesPicker series={series} defaultValue={["s1"]} max={max} locale="en-US" />
      <button type="button" onClick={() => setMax(2)}>
        At most two
      </button>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
