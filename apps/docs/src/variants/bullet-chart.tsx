import { BulletChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/bullet-chart.ts";

const data = [
  { name: "North", now: 68, goal: 75 },
  { name: "South", now: 84, goal: 75 },
];

export default function BulletChartVariant({
  orientation,
  bands,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <BulletChart
      label="Scores"
      data={state === "empty" ? [] : data}
      index="name"
      valueKey="now"
      targetKey="goal"
      bands={bands === "ranges" ? [50, 75, 100] : undefined}
      orientation={orientation}
      size={size}
      loading={state === "loading"}
      indexLabel="Team"
      locale="en-US"
      className="w-72"
    />
  );
}
