"use client";

import { LiveChart, useInterval, useLiveRows } from "glowyx-ui";
import { useRef } from "react";

const start = Date.UTC(2026, 11, 9, 14);
const measure = (time: number) => ({
  time,
  load: 46 + 17 * Math.sin(time / 9100) + 9 * Math.sin(time / 2700) + 5 * Math.sin(time / 1130),
});
const lastMinute = Array.from({ length: 64 }, (_, i) => measure(start - (63 - i) * 1000));

export default function LiveChartBasic() {
  const { rows, push } = useLiveRows({ initialRows: lastMinute });
  const time = useRef(start);

  // Stands for a socket that sends one measurement a second.
  useInterval(() => {
    time.current += 1000;
    push(measure(time.current));
  }, 1000);

  return (
    <LiveChart
      data={rows}
      index="time"
      series={[{ key: "load", label: "Load" }]}
      min={0}
      max={100}
      format={{ style: "unit", unit: "percent", maximumFractionDigits: 0 }}
      label="Server load"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
