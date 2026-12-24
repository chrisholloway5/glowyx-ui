import { AreaChart } from "glowyx-ui";

const users = [
  { day: "2026-01-05", users: 120 },
  { day: "2026-02-02", users: 260 },
  { day: "2026-03-02", users: 310 },
  { day: "2026-04-06", users: 520 },
  { day: "2026-05-04", users: 570 },
  { day: "2026-06-01", users: 890 },
];

export default function ChartAnnotationsEvents() {
  return (
    <AreaChart
      data={users}
      index="day"
      indexScale="time"
      series={[{ key: "users", label: "Users" }]}
      annotations={[
        { type: "event", at: "2026-01-20", label: "Version 1", icon: "number" },
        { type: "event", at: "2026-03-18", label: "Version 2", icon: "number" },
        { type: "event", at: "2026-05-11", label: "Version 3", icon: "number" },
        { type: "note", at: "2026-04-06", value: 520, text: "In the news" },
      ]}
      label="Users and releases"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
