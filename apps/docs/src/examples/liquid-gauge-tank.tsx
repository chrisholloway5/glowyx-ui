import { LiquidGauge } from "glowyx-ui";

const tanks = [
  { name: "Rainwater, north roof", litres: 3150 },
  { name: "Rainwater, barn", litres: 1840 },
  { name: "Well", litres: null },
];

export default function LiquidGaugeTank() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-6">
      {tanks.map(({ name, litres }) => (
        <LiquidGauge
          key={name}
          shape="tank"
          value={litres}
          max={5000}
          target={2500}
          targetLabel="Refill"
          noValueLabel="Sensor is off"
          format={{ style: "unit", unit: "liter" }}
          label={name}
          showLabel
          locale="en-US"
          className="max-w-44"
        />
      ))}
    </div>
  );
}
