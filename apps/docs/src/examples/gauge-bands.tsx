import { Gauge, type MeasureBand } from "glowyx-ui";

const zones: MeasureBand[] = [
  { to: 50, label: "Poor", tone: "error" },
  { to: 90, label: "Fair", tone: "warning" },
  { to: 100, label: "Good", tone: "success" },
];

export default function GaugeBands() {
  return (
    <Gauge
      label="Page speed"
      showLabel
      value={84}
      bands={zones}
      target={90}
      ticks
      indicator="marker"
      locale="en-US"
    />
  );
}
