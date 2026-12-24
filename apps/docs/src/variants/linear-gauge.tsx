import { LinearGauge, type MeasureBand } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/linear-gauge.ts";

const zones: MeasureBand[] = [
  { to: 18, label: "Cold", tone: "neutral" },
  { to: 25, label: "Good", tone: "success" },
  { to: 40, label: "Hot", tone: "error" },
];
const values = { default: 21, "no-value": null, over: 46 };

export default function LinearGaugeVariant({
  orientation,
  indicator,
  bands,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <LinearGauge
      label="Greenhouse"
      value={values[state]}
      max={40}
      orientation={orientation}
      indicator={indicator}
      bands={bands === "none" ? undefined : zones}
      variant={bands === "solid" ? "solid" : "soft"}
      size={size}
      format={{ style: "unit", unit: "celsius" }}
      locale="en-US"
      className={orientation === "horizontal" ? "w-72" : undefined}
    />
  );
}
