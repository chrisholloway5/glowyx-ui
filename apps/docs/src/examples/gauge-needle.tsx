import { Gauge } from "glowyx-ui";

export default function GaugeNeedle() {
  return (
    <Gauge
      label="Speed"
      showLabel
      value={132}
      max={120}
      sweep={180}
      indicator="needle"
      ticks={[0, 40, 80, 120]}
      format={{ style: "unit", unit: "kilometer-per-hour" }}
      caption="Over the limit of the road"
      locale="en-US"
    />
  );
}
