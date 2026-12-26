import { VennDiagram } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type vennDiagram from "../content/items/venn-diagram.ts";

const people = [
  { id: "mail", label: "Mail", size: 165 },
  { id: "chat", label: "Chat", size: 110 },
  { id: "calls", label: "Calls", size: 80 },
];
const shared = [
  { sets: ["mail", "chat"], size: 45 },
  { sets: ["mail", "calls"], size: 34 },
  { sets: ["chat", "calls"], size: 28 },
  { sets: ["mail", "chat", "calls"], size: 17 },
];

export default function VennDiagramVariant({
  sets,
  proportional,
  showValues,
  size,
  state,
}: CombinationOf<typeof vennDiagram>) {
  const count = state === "empty" ? 0 : Number(sets);
  return (
    <VennDiagram
      sets={people.slice(0, count)}
      overlaps={shared.slice(0, count === 3 ? 4 : 1)}
      proportional={proportional === "yes"}
      showValues={showValues}
      size={size}
      value={state === "selected" ? "mail&chat" : undefined}
      label="Customers of the products"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
