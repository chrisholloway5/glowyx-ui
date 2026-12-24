"use client";

import {
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  type ChartPanelStatus,
  ChartPanelTitle,
  LineChart,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const power = [
  { hour: "06:00", solar: 0.4 },
  { hour: "08:00", solar: 2.1 },
  { hour: "10:00", solar: 4.6 },
  { hour: "12:00", solar: 5.8 },
  { hour: "14:00", solar: 5.2 },
  { hour: "16:00", solar: 3.4 },
  { hour: "18:00", solar: 1.2 },
];

export default function ChartPanelError() {
  const [status, setStatus] = useState<ChartPanelStatus>("error");
  const request = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(request.current), []);

  function load() {
    setStatus("loading");
    // Stands in for your request.
    request.current = setTimeout(() => setStatus("ready"), 1500);
  }

  return (
    <ChartPanel status={status} onRetry={load} className="w-full max-w-xl">
      <ChartPanelHeader>
        <ChartPanelTitle>Power from the roof</ChartPanelTitle>
        <ChartPanelDescription>Kilowatts, today</ChartPanelDescription>
      </ChartPanelHeader>
      <ChartPanelContent errorLabel="The inverter didn't answer">
        <LineChart
          data={power}
          index="hour"
          series={[{ key: "solar", label: "Power", area: true }]}
          format={{ minimumFractionDigits: 1 }}
          label="Power from the roof"
          locale="en-US"
        />
      </ChartPanelContent>
    </ChartPanel>
  );
}
