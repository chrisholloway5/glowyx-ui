import { RidgelineChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type ridgelineChart from "../content/items/ridgeline-chart.ts";

const seasons = [
  { season: "Spring", middle: 11, spread: 2.4 },
  { season: "Summer", middle: 20, spread: 1.4 },
  { season: "Autumn", middle: 12, spread: 2 },
  { season: "Winter", middle: 2, spread: 1.8 },
];
/** Invented days: most of them near the middle of their season. */
const days = seasons.flatMap(({ season, middle, spread }) =>
  Array.from({ length: 30 }, (_, i) => {
    const part = (i + 0.5) / 30;
    const value = middle + spread * Math.log(part / (1 - part));
    return { season, degrees: Math.round(value * 10) / 10 };
  }),
);
const overlaps = { none: 1, some: 1.6, strong: 2.6 } as const;

export default function RidgelineChartVariant({
  rowHeight,
  fill,
  overlap,
  scale,
}: CombinationOf<typeof ridgelineChart>) {
  return (
    <RidgelineChart
      data={days}
      index="season"
      valueKey="degrees"
      rowHeight={rowHeight}
      fill={fill}
      overlap={overlaps[overlap]}
      scale={scale}
      label="Degrees by season"
      locale="en-US"
      className="w-72"
    />
  );
}
