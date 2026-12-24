import { BarRaceChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/bar-race-chart.ts";

const cups = {
  Espresso: [320, 335, 350],
  "Flat white": [180, 260, 390],
  Tea: [240, 225, 210],
  Cocoa: [40, 52, 61],
};
const rows = Object.entries(cups).flatMap(([drink, counts]) =>
  counts.map((count, i) => ({ drink, year: 2023 + i, count })),
);
const steps = { paused: 0, playing: 1, ended: 2 } as const;

export default function BarRaceChartVariant({ state, labels, size }: CombinationOf<typeof item>) {
  return (
    <BarRaceChart
      data={rows}
      index="year"
      nameKey="drink"
      valueKey="count"
      valueLabel="Cups"
      timeLabel="Year"
      labels={labels}
      size={size}
      step={steps[state]}
      playing={state === "playing"}
      // Holds the picture still.
      speed={0}
      label="Cups a day"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
