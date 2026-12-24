import { type MeasureBand, Meter, MeterLabel, MeterValue } from "glowyx-ui";

const bands: MeasureBand[] = [
  { to: 15, label: "Charge now", tone: "error" },
  { to: 30, label: "Low", tone: "warning" },
  { to: 100, label: "Good", tone: "success" },
];

const batteries = [
  { name: "Headphones", charge: 84 },
  { name: "Keyboard", charge: 26 },
  { name: "Mouse", charge: 9 },
];

export default function MeterSegments() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-6">
      {batteries.map(({ name, charge }) => (
        <Meter key={name} value={charge} bands={bands} track="segments" size="lg">
          <MeterLabel>{name}</MeterLabel>
          <MeterValue />
        </Meter>
      ))}
    </div>
  );
}
