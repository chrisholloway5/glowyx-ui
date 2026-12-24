import { AreaChart } from "glowyx-ui";

const days = [
  { day: "2026-03-02", done: 0, doing: 2, waiting: 18 },
  { day: "2026-03-03", done: 1, doing: 4, waiting: 17 },
  { day: "2026-03-05", done: 4, doing: 5, waiting: 15 },
  { day: "2026-03-06", done: 6, doing: 4, waiting: 14 },
  { day: "2026-03-09", done: 9, doing: 6, waiting: 13 },
  { day: "2026-03-10", done: 13, doing: 5, waiting: 10 },
  { day: "2026-03-12", done: 17, doing: 5, waiting: 8 },
  { day: "2026-03-13", done: 21, doing: 3, waiting: 6 },
];

export default function AreaChartFlow() {
  return (
    <AreaChart
      data={days}
      index="day"
      indexScale="time"
      series={[
        { key: "done", label: "Done" },
        { key: "doing", label: "In progress" },
        { key: "waiting", label: "Waiting" },
      ]}
      legend="toggle"
      annotations={[{ type: "event", at: "2026-03-09", label: "Second team joins", icon: "flag" }]}
      label="Tasks by state"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
