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
      onAdd={(part) =>
        setPeople((all) => [
          ...all,
          { id: String(all.length + 1), name: "Noor Aziz", part, stance: "unknown" },
        ])
      }
      onChange={async (id, patch, row) => {
        await new Promise((done) => setTimeout(done, 100));
        if (patch.stance === "against") throw new Error("Somebody else has it open.");
        setPeople((all) =>
          all.map((one) =>
            one.id === id && one.part === row.part ? ({ ...one, ...patch } as BuyingPerson) : one,
          ),
        );
      }}
    />
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
