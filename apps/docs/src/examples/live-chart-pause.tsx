"use client";

import { LiveChart, LiveChartToggle, useInterval, useLiveRows } from "glowyx-ui";
import { useRef, useState } from "react";

const start = Date.UTC(2026, 11, 9, 14);
const measure = (time: number) => ({
  time,
  read: 240 + 90 * Math.sin(time / 8300) + 30 * Math.sin(time / 1900),
  written: 130 + 50 * Math.sin(time / 6100 + 2) + 20 * Math.sin(time / 1500),
});
const lastMinute = Array.from({ length: 64 }, (_, i) => measure(start - (63 - i) * 1000));

export default function LiveChartPause() {
  const [paused, setPaused] = useState(true);
  const { rows, push } = useLiveRows({ initialRows: lastMinute });
  const time = useRef(start);

  useInterval(() => {
    time.current += 1000;
    push(measure(time.current));
  }, 1000);

  return (
    <section className="flex w-full max-w-xl flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-medium text-sm">Disk, MB a second</h3>
        <LiveChartToggle paused={paused} onPausedChange={setPaused} />
      </header>
      <LiveChart
        data={rows}
        index="time"
        series={[
          { key: "read", label: "Read" },
          { key: "written", label: "Written" },
        ]}
        paused={paused}
        showToggle={false}
        format={{ maximumFractionDigits: 0 }}
        label="Disk, MB a second"
        locale="en-US"
      />
    </section>
  );
}
