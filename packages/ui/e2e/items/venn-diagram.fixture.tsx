// Three sets, and two that hardly touch and have long names, for venn-diagram.spec.ts.
import { createRoot } from "react-dom/client";
import { VennDiagram } from "../../src/components/charts/venn-diagram.js";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <VennDiagram
      sets={[
        { id: "bus", label: "Bus", size: 420 },
        { id: "bike", label: "Bike", size: 310 },
        { id: "car", label: "Car", size: 260 },
      ]}
      overlaps={[
        { sets: ["bus", "bike"], size: 130 },
        { sets: ["bus", "car"], size: 90 },
        { sets: ["bike", "car"], size: 85 },
        { sets: ["bus", "bike", "car"], size: 40 },
      ]}
      label="To work"
      locale="en-US"
    />
    <VennDiagram
      sets={[
        { id: "a", label: "Everybody who has written to us", size: 1000 },
        { id: "b", label: "Everybody who has called", size: 30 },
      ]}
      overlaps={[{ sets: ["a", "b"], size: 2 }]}
      label="Thin"
      locale="en-US"
    />
    <VennDiagram
      sets={[
        { id: "a", label: "Mammals", size: 50 },
        { id: "b", label: "WWW", size: 40 },
        { id: "c", label: "Gamma", size: 30 },
      ]}
      overlaps={[{ sets: ["a", "b"], size: 10 }]}
      label="Wide letters"
      locale="en-US"
    />
  </main>,
);
