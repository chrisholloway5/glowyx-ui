import { LinearGauge } from "glowyx-ui";

export default function LinearGaugeSeveral() {
  return (
    <LinearGauge
      label="Response time today"
      values={[
        { id: "median", label: "Median", value: 180 },
        { id: "slow", label: "Slowest tenth", value: 240 },
        { id: "slowest", label: "Slowest", value: 710 },
      ]}
      max={800}
      format={{ style: "unit", unit: "millisecond" }}
      bands={[
        { to: 300, label: "Quick", tone: "success" },
        { to: 600, label: "Slow", tone: "warning" },
        { to: 800, label: "Too slow", tone: "error" },
      ]}
      locale="en-US"
      className="max-w-lg"
    />
  );
}
