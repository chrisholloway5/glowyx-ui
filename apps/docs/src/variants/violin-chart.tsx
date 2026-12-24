import { ViolinChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type violinChart from "../content/items/violin-chart.ts";

/** Invented hours: most of them near the middle. */
const hours = (team: string, week: string, middle: number, spread: number) =>
  Array.from({ length: 24 }, (_, i) => {
    const part = (i + 0.5) / 24;
    const value = middle + spread * Math.log(part / (1 - part));
    return { team, week, hours: Math.round(value * 10) / 10 };
  });
const tasks = [
  ...hours("Red", "first", 12, 1.6),
  ...hours("Red", "second", 9, 1.2),
  ...hours("Blue", "first", 18, 2),
  ...hours("Blue", "second", 15, 2.4),
];

export default function ViolinChartVariant({
  inner,
  shape,
  orientation,
  size,
}: CombinationOf<typeof violinChart>) {
  return (
    <ViolinChart
      data={tasks}
      index="team"
      valueKey="hours"
      inner={inner}
      split={
        shape === "split"
          ? {
              key: "week",
              series: [
                { key: "first", label: "First week" },
                { key: "second", label: "Second week" },
              ],
            }
          : undefined
      }
      half={shape === "half"}
      orientation={orientation}
      size={size}
      label="Hours for a task by team"
      locale="en-US"
      className="w-72"
    />
  );
}
