import { PyramidDiagram } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pyramidDiagram from "../content/items/pyramid-diagram.ts";

const plans = [
  { id: "team", label: "Team", value: 150 },
  { id: "pro", label: "Pro", value: 320 },
  { id: "free", label: "Free", value: 530 },
];

export default function PyramidDiagramVariant({
  heights,
  direction,
  labels,
  size,
  state,
}: CombinationOf<typeof pyramidDiagram>) {
  return (
    <PyramidDiagram
      layers={state === "empty" ? [] : direction === "down" ? [...plans].reverse() : plans}
      heights={heights}
      direction={direction}
      labels={labels}
      size={size}
      value={state === "selected" ? "pro" : undefined}
      label="Customers by plan"
      locale="en-US"
      className="w-150 max-w-full"
    />
  );
}
