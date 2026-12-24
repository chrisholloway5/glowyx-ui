// A map with texts of very different lengths, for journey-map.spec.ts.
import { createRoot } from "react-dom/client";
import { JourneyMap } from "../../src/components/charts/journey-map.js";

const long =
  "Asks in the shop, waits for an answer, asks again by mail, and then buys Donaudampfschifffahrtsgesellschaftskapitänsmützen elsewhere";
const stages = ["Hear", "Find", "Compare", "Buy", "Use", "Repair"].map((label) => ({
  id: label.toLowerCase(),
  label,
}));

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <JourneyMap
      stages={stages}
      lanes={[
        { id: "does", label: "Does", cells: { hear: "Listens", find: long, buy: ["Pays", long] } },
      ]}
      mood={{
        points: [
          { stage: "hear", value: 2 },
          { stage: "find", value: -2, note: long },
          { stage: "compare", value: 0 },
          { stage: "buy", value: 1 },
          { stage: "use", value: 1 },
          { stage: "repair", value: -1 },
        ],
      }}
      defaultValue="find"
      headTitle="Donaudampfschifffahrtsgesellschaftskapitänswitwe"
      label="Buying a cap"
    />,
  );
