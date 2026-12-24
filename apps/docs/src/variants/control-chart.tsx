import { ControlChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type controlChart from "../content/items/control-chart.ts";

const calm = [21, 24, 20, 23, 25, 21, 22, 24, 20, 23, 21, 24, 22, 25, 21, 23];
const counts = [90, 120, 100, 70, 110, 130, 95, 60, 105, 120, 100, 80, 115, 90, 125, 100];
const upset = calm.map((value, i) => (i === 4 ? 33 : i > 7 ? 25 + (i % 3) : value));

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
    count: counts[i] ?? 100,
  }));
  return (
    <ControlChart
      data={rows}
      index="lot"
      valueKey="value"
      kind={kind}
      countKey="count"
      limits={
        state === "with signals"
          ? kind === "share"
            ? { center: 0.225, low: 0.15, high: 0.3 }
            : { center: 22.5, low: 15, high: 30 }
          : "auto"
      }
      zones={zones === "with"}
      size={size}
      label="Checks by lot"
      locale="en-US"
      className="w-72"
    />
  );
}
