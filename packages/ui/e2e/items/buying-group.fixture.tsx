import { useState } from "react";
import { createRoot } from "react-dom/client";
import { BuyingGroup, type BuyingPerson } from "../../src/components/ui/buying-group.js";

const parts = [
  { id: "decides", label: "Decides", needed: true },
  { id: "pays", label: "Pays", needed: true },
];

function App() {
  const [people, setPeople] = useState<BuyingPerson[]>([
    {
      id: "1",
      name: "Anastasia Maximiliane von Hohenstein-Ruiz",
      title: "Managing director of the whole northern district",
      part: "decides",
      stance: "unknown",
      tie: { with: "Ana", strength: "strong" },
    },
  ]);
  return (
    <BuyingGroup
      locale="en-US"
      parts={parts}
      people={people}
      onAdd={() => {}}
      onChange={(id, patch) =>
        setPeople((all) =>
          all.map((one) => (one.id === id ? ({ ...one, ...patch } as BuyingPerson) : one)),
        )
      }
    />
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
