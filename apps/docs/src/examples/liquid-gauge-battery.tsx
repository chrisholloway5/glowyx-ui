import { LiquidGauge, type MeasureBand } from "glowyx-ui";

const bands: MeasureBand[] = [
  { to: 0.2, label: "Charge now", tone: "error" },
  { to: 0.5, label: "Half a day left", tone: "warning" },
  { to: 1, label: "Good for today", tone: "success" },
];

const scanners = [
  { name: "Scanner 1", charge: 0.86 },
  { name: "Scanner 2", charge: 0.41 },
  { name: "Scanner 3", charge: 0.09 },
];

export default function LiquidGaugeBattery() {
  return (
    <div className="flex flex-wrap justify-center gap-8">
      {scanners.map(({ name, charge }) => (
        <LiquidGauge
          key={name}
          shape="battery"
          size="sm"
          value={charge}
          max={1}
          bands={bands}
          format={{ style: "percent" }}
          label={name}
          showLabel
          locale="en-US"
        />
      ))}
    </div>
  );
}
