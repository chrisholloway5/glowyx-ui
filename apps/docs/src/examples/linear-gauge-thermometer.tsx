import { LinearGauge } from "glowyx-ui";

export default function LinearGaugeThermometer() {
  return (
    <LinearGauge
      label="Living room"
      value={21.5}
      min={0}
      max={40}
      indicator="bulb"
      format={{ style: "unit", unit: "celsius" }}
      second={{
        format: { style: "unit", unit: "fahrenheit", maximumFractionDigits: 0 },
        convert: { factor: 1.8, offset: 32 },
      }}
      locale="en-US"
    />
  );
}
