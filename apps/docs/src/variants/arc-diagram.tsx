import { ArcDiagram } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type arcDiagram from "../content/items/arc-diagram.ts";

const stops = [
  { id: "Harbour", group: "Blue" },
  { id: "Market", group: "Red" },
  { id: "Park", group: "Blue" },
  { id: "Museum", group: "Red" },
  { id: "Station", group: "Blue" },
  { id: "Hill", group: "Red" },
];
const rides = [
  { source: "Harbour", target: "Station" },
  { source: "Harbour", target: "Park" },
  { source: "Market", target: "Hill" },
  { source: "Station", target: "Market" },
  { source: "Station", target: "Hill" },
  { source: "Museum", target: "Station" },
  { source: "Hill", target: "Museum" },
];

export default function ArcDiagramVariant({
  orientation,
  order,
  sides,
  size,
  state,
}: CombinationOf<typeof arcDiagram>) {
  return (
    <ArcDiagram
      nodes={state === "empty" ? [] : stops}
      links={state === "empty" ? [] : rides}
      orientation={orientation}
      order={order}
      sides={sides}
      size={size}
      value={state === "selected" ? "Station" : undefined}
      label="Direct rides between stops"
      className="w-88 max-w-full"
    />
  );
}
