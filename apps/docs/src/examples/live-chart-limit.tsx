"use client";

import { LiveChart, useInterval, useLiveRows } from "glowyx-ui";
import { useRef } from "react";

const start = Date.UTC(2026, 11, 9, 14);
const measure = (time: number) => ({
  time,
  celsius: 71 + 9 * Math.sin(time / 7400 + 1) + 4 * Math.sin(time / 2100),
});
const lastMinute = Array.from({ length: 64 }, (_, i) => measure(start - (63 - i) * 1000));

export default function LiveChartLimit() {
  const { rows, push } = useLiveRows({ initialRows: lastMinute });
  const time = useRef(start);

  useInterval(() => {
    time.current += 1000;
    push(measure(time.current));
  }, 1000);

  return (
    <LiveChart
      data={rows}
      index="time"
      series={[{ key: "celsius", label: "Temperature" }]}
      min={50}
      max={90}
      annotations={[{ type: "line", axis: "value", at: 80, label: "Too hot", tone: "error" }]}
      format={{ style: "unit", unit: "celsius", maximumFractionDigits: 0 }}
      label="Processor temperature"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
