"use client";

import { Button, HorizonChart } from "glowyx-ui";
import { useEffect, useState } from "react";

const services = ["Checkout", "Search", "Sign-in", "Payments", "Mail", "Images"];
const START = Date.UTC(2026, 2, 12, 9, 0, 0);
const SHOWN = 120;

/** Made-up answer times in milliseconds, one for each second. */
function secondAt(second: number) {
  const time = (service: number) => {
    const wave = Math.sin(second / 9 + service * 2) + 0.6 * Math.sin(second / 2.3 + service);
    const slow = (second + service * 37) % 90 < 6 ? 260 : 0;
    return Math.round(120 + 45 * wave + slow);
  };
  return {
    time: START + second * 1000,
    ...Object.fromEntries(services.map((name, service) => [name, time(service)])),
  } as { time: number } & Record<string, number>;
}

export default function HorizonChartLive() {
  const [last, setLast] = useState(SHOWN);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setLast((second) => second + 1), 1000);
    return () => clearInterval(timer);
  }, [live]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-4">
      <Button size="sm" variant="outline" onClick={() => setLive(!live)}>
        {live ? "Pause" : "Go live"}
      </Button>
      <HorizonChart
        data={Array.from({ length: SHOWN }, (_, i) => secondAt(last - SHOWN + 1 + i))}
        index="time"
        indexScale="time"
        series={services.map((name) => ({ key: name, label: name }))}
        // Fixed, or the colours of all rows would change whenever a peak comes or goes.
        bandSize={150}
        label="Answer times of the last two minutes"
        format={{ style: "unit", unit: "millisecond" }}
        locale="en-US"
        className="w-full"
      />
    </div>
  );
}
