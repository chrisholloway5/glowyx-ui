import { Heatmap } from "glowyx-ui";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
/** Messages in each hour of a day, from 6:00 to 21:00. */
const messages = [
  [3, 8, 21, 34, 38, 29, 14, 27, 36, 33, 24, 12, 6, 4, 3, 2],
  [4, 9, 24, 37, 41, 31, 16, 30, 38, 35, 26, 13, 7, 5, 3, 2],
  [3, 9, 22, 35, 40, 30, 15, 29, 39, 34, 25, 14, 7, 4, 4, 3],
  [4, 8, 23, 36, 37, 28, 15, 28, 35, 32, 23, 12, 6, 5, 3, 2],
  [3, 7, 19, 30, 33, 25, 12, 21, 24, 18, 11, 6, 3, 2, 1, 1],
  [0, 1, 2, 4, 6, 5, 3, 3, 4, 3, 2, 2, 1, 1, 1, 0],
  [0, 0, 1, 2, 3, 3, 2, 2, 3, 4, 4, 5, 7, 6, 4, 2],
];

const hours = Array.from({ length: 16 }, (_, hour) => ({
  key: `h${hour + 6}`,
  label: String(hour + 6).padStart(2, "0"),
}));
const rows = weekdays.map((day, row) => ({
  day,
  ...Object.fromEntries(hours.map(({ key }, hour) => [key, messages[row]?.[hour] ?? null])),
})) as { day: string; [hour: string]: string | number | null }[];

export default function HeatmapCircles() {
  return (
    <Heatmap
      data={rows}
      index="day"
      series={hours}
      mark="circle"
      size="sm"
      valueLabel={{ one: "{value} message", other: "{value} messages" }}
      label="When the team writes"
      indexLabel="Day"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
