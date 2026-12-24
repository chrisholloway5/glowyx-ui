"use client";

import { LiveChart, LiveChartToggle, useInterval, useLiveRows } from "glowyx-ui";
import { useRef, useState } from "react";

const start = Date.UTC(2026, 11, 9, 14);
const measure = (time: number) => ({
  time,
  cpu: 48 + 20 * Math.sin(time / 7700) + 8 * Math.sin(time / 1700),
  memory: 63 + 6 * Math.sin(time / 15_000),
  requests: 820 + 260 * Math.sin(time / 9400 + 1) + 90 * Math.sin(time / 2300),
  errors: 4 + 3 * Math.sin(time / 5200) + Math.sin(time / 1400),
});
const lastMinute = Array.from({ length: 64 }, (_, i) => measure(start - (63 - i) * 1000));
const charts = [
  { key: "cpu", label: "CPU, %", max: 100 },
  { key: "memory", label: "Memory, %", max: 100 },
  { key: "requests", label: "Requests a second", max: 1200 },
  { key: "errors", label: "Errors a minute", max: 10 },
] as const;

export default function LiveChartGroup() {
  const [paused, setPaused] = useState(false);
  const { rows, push } = useLiveRows({ initialRows: lastMinute });
  const time = useRef(start);

  useInterval(() => {
    time.current += 1000;
    push(measure(time.current));
  }, 1000);

  return (
    <section className="flex w-full max-w-3xl flex-col gap-4">
      <LiveChartToggle paused={paused} onPausedChange={setPaused} className="self-end" />
      <div className="grid gap-6 sm:grid-cols-2">
        {charts.map(({ key, label, max }) => (
          <LiveChart
            key={key}
            data={rows}
            index="time"
            series={[{ key, label }]}
            min={0}
            max={max}
            paused={paused}
            showToggle={false}
            size="sm"
            showLabel
            format={{ maximumFractionDigits: 0 }}
            label={label}
            locale="en-US"
          />
        ))}
      </div>
    </section>
  );
}
