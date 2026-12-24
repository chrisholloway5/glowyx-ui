import { addDays, CalendarHeatmap } from "glowyx-ui";

/** Open from Monday to Friday. */
const visitors = Array.from({ length: 181 }, (_, day) => ({
  date: addDays("2026-01-01", day),
  value: 18 + ((day * 29) % 47) + Math.floor(day / 6),
})).filter((_, day) => (day + 3) % 7 < 5);

export default function CalendarHeatmapMonths() {
  return (
    <CalendarHeatmap
      data={visitors}
      view="months"
      valueLabel={{ one: "{value} visitor", other: "{value} visitors" }}
      nothingLabel="Closed"
      weekStartsOn={1}
      label="Visitors in the reading room"
      locale="en-GB"
      className="w-full max-w-xl"
    />
  );
}
