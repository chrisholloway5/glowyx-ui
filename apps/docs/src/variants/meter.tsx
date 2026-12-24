import { Meter, MeterLabel, MeterValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/meter.ts";

const values = { default: 64, over: 112, "no-value": null };

export default function MeterVariant({ track, size, tone, state }: CombinationOf<typeof item>) {
  return (
    <Meter
      value={values[state]}
      tone={tone}
      size={size}
      track={track}
      locale="en-US"
      className="w-44"
    >
      <MeterLabel>Storage</MeterLabel>
      <MeterValue />
    </Meter>
  );
}
