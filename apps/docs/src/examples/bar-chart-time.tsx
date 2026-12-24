import { BarChart } from "glowyx-ui";

// The counter was out of order on 6 and 7 May.
const visitors = [
  { day: "2026-05-01", visitors: 310 },
  { day: "2026-05-02", visitors: 482 },
  { day: "2026-05-03", visitors: 455 },
  { day: "2026-05-04", visitors: 268 },
  { day: "2026-05-05", visitors: 281 },
  { day: "2026-05-08", visitors: 334 },
  { day: "2026-05-09", visitors: 517 },
  { day: "2026-05-10", visitors: 498 },
  { day: "2026-05-11", visitors: 243 },
  { day: "2026-05-12", visitors: 259 },
];

export default function BarChartTime() {
  return (
    <BarChart
      data={visitors}
      index="day"
      indexScale="time"
      series={[{ key: "visitors", label: "Visitors" }]}
      label="Museum visitors by day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
