// Many series behind a button, at a narrow width.
import { createRoot } from "react-dom/client";
import { SeriesPicker } from "../../src/components/charts/series-picker.js";

const series = Array.from({ length: 500 }, (_, i) => ({
  id: `s${i + 1}`,
  label: `Series ${i + 1}`,
  group: i < 250 ? "First half" : "Second half",
}));

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ width: 288, padding: 16 }}>
      <SeriesPicker series={series} defaultValue={["s1"]} locale="en-US" />
    </main>,
  );
}
