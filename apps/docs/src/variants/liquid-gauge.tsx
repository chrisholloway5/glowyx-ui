import { LiquidGauge } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/liquid-gauge.ts";

export default function LiquidGaugeVariant({ state, ...look }: CombinationOf<typeof item>) {
  return (
    <LiquidGauge
      {...look}
      value={state === "no-value" ? null : 28}
      max={100}
      label="Filled"
      locale="en-US"
    />
  );
}
