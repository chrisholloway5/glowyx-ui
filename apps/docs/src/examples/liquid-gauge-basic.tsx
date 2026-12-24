import { LiquidGauge } from "glowyx-ui";

export default function LiquidGaugeBasic() {
  return (
    <LiquidGauge
      value={1.4}
      max={2}
      format={{ style: "unit", unit: "liter" }}
      label="Water drunk today"
      showLabel
      locale="en-US"
    />
  );
}
