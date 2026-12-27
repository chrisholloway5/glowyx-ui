// A large table with one hole, at a narrow width.
import { createRoot } from "react-dom/client";
import { MissingDataChart } from "../../src/components/charts/missing-data-chart.js";

const rows = Array.from({ length: 100_000 }, (_, i) => ({
  a: i === 50_000 ? null : 1,
  b: i % 2 ? "" : "x",
}));

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ width: 288, padding: 16 }}>
      <MissingDataChart
        rows={rows}
        columns={[
          { id: "a", label: "One hole in a hundred thousand" },
          { id: "b", label: "Half" },
        ]}
        label="Gaps"
        locale="en-US"
      />
    </main>,
  );
}
