import { ControlChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type controlChart from "../content/items/control-chart.ts";

const calm = [21, 24, 20, 23, 25, 21, 22, 24, 20, 23, 21, 24, 22, 25, 21, 23];
const counts = [90, 120, 100, 70, 110, 130, 95, 60, 105, 120, 100, 80, 115, 90, 125, 100];
/** One value far out, and then eight on one side of the centre. */
const upset = [...calm.slice(0, 10), 40, 25, 26, 24, 26, 25, 27, 25, 26];

export default function ControlChartVariant({
  kind,
  zones,
  state,
  size,
}: CombinationOf<typeof controlChart>) {
  const values = state === "with signals" ? upset : calm.slice(0, state === "in control" ? 16 : 6);
  const rows = values.map((value, i) => ({
    lot: `Lot ${i + 1}`,
    value: kind === "share" ? value / 100 : value,
    count: counts[i % counts.length] ?? 100,
  }));
  return (
    <ControlChart
      data={rows}
      index="lot"
      valueKey="value"
      kind={kind}
      countKey="count"
      // The calm rows alone say what is usual.
      baselineRows={10}
      zones={zones === "with"}
      size={size}
      label="Checks by lot"
      locale="en-US"
      className="w-72"
    />
  );
}
