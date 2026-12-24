import { Meter, MeterLabel, MeterValue } from "glowyx-ui";

export default function MeterLimit() {
  return (
    <Meter
      value={148}
      max={200}
      marks={[120]}
      tone="warning"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      className="max-w-sm"
    >
      <MeterLabel>Spent on groceries, planned $120</MeterLabel>
      <MeterValue />
    </Meter>
  );
}
