import { Gauge, type MeasureBand } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/gauge.ts";

const zones: MeasureBand[] = [
  { to: 40, label: "Low", tone: "error" },
  { to: 70, label: "Fair", tone: "warning" },
  { to: 100, label: "Good", tone: "success" },
];

export default function GaugeVariant({
  sweep,
  indicator,
  track,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Gauge
      label="Score"
      value={state === "no-value" ? null : 62}
      sweep={sweep === "180" ? 180 : sweep === "300" ? 300 : 240}
      indicator={indicator}
      track={track}
      bands={track === "bands" ? zones : undefined}
      locale="en-US"
      className="w-48"
    />
  );
}
