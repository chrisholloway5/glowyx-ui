import { LinearGauge } from "glowyx-ui";

export default function LinearGaugeBalance() {
  return (
    <LinearGauge
      label="Budget left this month"
      value={-240}
      min={-500}
      max={1000}
      indicator="fill"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      ticks={[-500, 0, 500, 1000]}
      locale="en-US"
      className="max-w-md"
    />
  );
}
