import { LiveChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type liveChart from "../content/items/live-chart.ts";

const start = Date.UTC(2026, 11, 9, 14);
const lastMinute = Array.from({ length: 63 }, (_, i) => ({
  time: start + i * 1000,
  load: 46 + 17 * Math.sin(i / 9) + 9 * Math.sin(i / 2.7),
}));

export default function LiveChartVariant({ fill, state, size }: CombinationOf<typeof liveChart>) {
  return (
    <LiveChart
      data={state === "empty" ? [] : lastMinute}
      index="time"
      series={[{ key: "load", label: "Load" }]}
      area={fill === "area"}
      defaultPaused={state === "paused"}
      staleAfter={state === "stale" ? 0 : 1e9}
      // No feed: the window would move on without new rows.
      animate="none"
      size={size}
      min={0}
      max={100}
      format={{ maximumFractionDigits: 0 }}
      label="Server load"
      locale="en-US"
      className="w-72"
    />
  );
}
