import { CorrelationMatrix } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type correlationMatrix from "../content/items/correlation-matrix.ts";

const names = ["Price", "Views", "Rating", "Returns"];
const matrix = [
  [1, 0.12, 0.64, -0.28],
  [0.12, 1, 0.35, 0.05],
  [0.64, 0.35, 1, -0.83],
  [-0.28, 0.05, -0.83, 1],
];

export default function CorrelationMatrixVariant({
  part,
  mark,
  order,
  size,
  state,
}: CombinationOf<typeof correlationMatrix>) {
  return (
    <CorrelationMatrix
      names={state === "empty" ? [] : names}
      matrix={matrix}
      part={part}
      mark={mark}
      order={order}
      size={size}
      value={state === "selected" ? "Price:Rating" : undefined}
      label="What goes together in the shop"
      locale="en-US"
      className="w-96 max-w-full"
    />
  );
}
