// A tree whose second level is fetched, for drill-bar-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { DrillBarChart } from "../../src/components/charts/drill-bar-chart.js";

let failed = false;
async function loadChildren(id: string) {
  await new Promise((done) => setTimeout(done, 100));
  if (id === "/Asia" && !failed) {
    failed = true;
    throw new Error("offline");
  }
  return [
    { name: "A place with a long name", value: 30 },
    { name: "Somewhere", value: 12 },
  ];
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <DrillBarChart
      data={{
        name: "World",
        children: [
          { name: "Europe", value: 42 },
          { name: "Asia", value: 40 },
          { name: "Moon", value: 1 },
        ],
      }}
      loadChildren={loadChildren}
      hasChildren={({ name }) => name === "Europe" || name === "Asia"}
      label="Sales"
      locale="en-US"
      animate="none"
    />,
  );
