"use client";

import { type MeasureBand, Meter, MeterLabel, MeterValue } from "glowyx-ui";

const bands: MeasureBand[] = [
  { to: 80, label: "Enough room", tone: "neutral" },
  { to: 95, label: "Filling up", tone: "warning" },
  { to: 100, label: "Nearly full", tone: "error" },
];

const disks = [
  { name: "Photos", used: 62 },
  { name: "Backups", used: 88 },
  { name: "Mail archive", used: 97 },
];

export default function MeterBands() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      {disks.map(({ name, used }) => (
        <Meter key={name} value={used} bands={bands}>
          <MeterLabel>{name}</MeterLabel>
          <MeterValue>{(formatted, _, band) => `${formatted}, ${band?.label}`}</MeterValue>
        </Meter>
      ))}
    </div>
  );
}
