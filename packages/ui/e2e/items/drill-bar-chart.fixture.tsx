// A tree whose second level is fetched, for drill-bar-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { DrillBarChart } from "../../src/components/charts/drill-bar-chart.js";

let failed = false;
async function loadChildren(id: string) {
  // The test says when, or a slow machine would miss what shows until then.
  await new Promise((done) => window.addEventListener("answer", done, { once: true }));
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
          { name: "The islands of the southern ocean", value: 20 },
          { name: "Moon", value: 1 },
        ],
      }}
      loadChildren={loadChildren}
      hasChildren={({ name }) => name !== "Moon"}
      label="Sales"
      locale="en-US"
      animate="none"
    />,
  );
