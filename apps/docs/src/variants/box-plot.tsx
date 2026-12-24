import { BoxPlot } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type boxPlot from "../content/items/box-plot.ts";

const lengths = {
  Oak: [7, 9, 10, 11, 11, 12, 13, 14, 15, 24],
  Birch: [4, 5, 5, 6, 7, 7, 8, 9, 10, 11],
  Lime: [6, 8, 11, 12, 13, 14, 15, 16, 18, 20],
};
const leaves = Object.entries(lengths).flatMap(([tree, list]) =>
  list.map((length) => ({ tree, length })),
);

export default function BoxPlotVariant({
  orientation,
  points,
  whiskers,
  notch,
  size,
}: CombinationOf<typeof boxPlot>) {
  return (
    <BoxPlot
      data={leaves}
      index="tree"
      valueKey="length"
      orientation={orientation}
      points={points}
      whiskers={whiskers}
      notch={notch === "with"}
      size={size}
      label="Length of leaves"
      locale="en-US"
      className="w-72"
    />
  );
}
