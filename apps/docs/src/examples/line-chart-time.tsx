import { LineChart } from "glowyx-ui";

// Measured whenever the door was opened, and not at all between two and five.
const readings = [
  { at: "2026-12-07T21:00", celsius: 4.1 },
  { at: "2026-12-07T21:20", celsius: 4.6 },
  { at: "2026-12-07T21:35", celsius: 5.8 },
  { at: "2026-12-07T22:30", celsius: 4.4 },
  { at: "2026-12-07T23:50", celsius: 3.9 },
  { at: "2026-12-08T00:10", celsius: 4.9 },
  { at: "2026-12-08T01:00", celsius: 4.2 },
  { at: "2026-12-08T02:00", celsius: 3.8 },
  { at: "2026-12-08T03:30", celsius: null },
  { at: "2026-12-08T05:00", celsius: 3.6 },
  { at: "2026-12-08T05:15", celsius: 5.2 },
  { at: "2026-12-08T05:40", celsius: 6.1 },
  { at: "2026-12-08T06:30", celsius: 4.5 },
  { at: "2026-12-08T08:00", celsius: 4 },
];

export default function LineChartTime() {
  return (
    <LineChart
      data={readings}
      index="at"
      indexScale="time"
      series={[{ key: "celsius", label: "Cold room" }]}
      label="Temperature of the cold room overnight"
      points="all"
      curve="linear"
      format={{ style: "unit", unit: "celsius" }}
      indexLabel="Time"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
