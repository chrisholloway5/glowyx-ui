// Pyramids whose thin layers crowd their names, with details, pointing down, and one to press.
import { createRoot } from "react-dom/client";
import { PyramidDiagram } from "../../src/components/charts/pyramid-diagram.js";

const crowded = [
  { id: "a", label: "Board", value: 1, detail: "Meets four times a year." },
  { id: "b", label: "Directors", value: 0 },
  { id: "c", label: "Managers", value: 4 },
  { id: "d", label: "Everybody else in the company", value: 900 },
];
const goals = [
  { id: "vision", label: "Vision" },
  { id: "strategy", label: "Strategy" },
  { id: "projects", label: "Projects" },
  { id: "tasks", label: "Tasks" },
];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24, padding: 16 }}>
      <PyramidDiagram layers={crowded} label="Crowded" locale="en-US" />
      <PyramidDiagram
        layers={[...crowded].reverse()}
        direction="down"
        labels="side"
        label="Down"
        locale="en-US"
      />
      <PyramidDiagram layers={goals} defaultValue={null} label="To press" />
    </main>,
  );
