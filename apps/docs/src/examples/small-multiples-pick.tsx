"use client";

import { LineChart, SmallMultiples } from "glowyx-ui";
import { useState } from "react";

const hours = ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"];

const services = {
  Checkout: { typical: [120, 118, 164, 190, 182, 143], slowest: [310, 295, 520, 780, 640, 402] },
  Search: { typical: [64, 61, 88, 96, 99, 75], slowest: [180, 176, 260, 301, 322, 214] },
  Accounts: { typical: [45, 44, 52, 55, 53, 49], slowest: [98, 96, 131, 140, 137, 112] },
  Images: { typical: [210, 204, 231, 246, 240, 222], slowest: [560, 540, 610, 655, 642, 580] },
};

const timings = Object.entries(services).flatMap(([service, { typical, slowest }]) =>
  hours.map((hour, i) => ({
    service,
    hour,
    typical: typical[i] ?? 0,
    slowest: slowest[i] ?? 0,
  })),
);
const series = [
  { key: "typical", label: "Typical" },
  { key: "slowest", label: "Slowest 1%" },
] as const;
const milliseconds = { style: "unit", unit: "millisecond" } as const;

export default function SmallMultiplesPick() {
  const [service, setService] = useState<string | null>("Checkout");
  return (
    <div className="grid w-full max-w-3xl gap-8">
      <SmallMultiples
        data={timings}
        index="hour"
        groupKey="service"
        series={series}
        size="sm"
        value={service}
        onValueChange={setService}
        label="Response times by service"
        format={milliseconds}
        locale="en-US"
      />
      {service ? (
        <LineChart
          data={timings.filter((row) => row.service === service)}
          index="hour"
          series={series}
          label={`Response times of ${service}`}
          format={milliseconds}
          locale="en-US"
        />
      ) : (
        <p className="text-muted-foreground text-sm">Pick a service to see it large.</p>
      )}
    </div>
  );
}
