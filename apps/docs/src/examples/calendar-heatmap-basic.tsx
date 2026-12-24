import { addDays, CalendarHeatmap } from "glowyx-ui";

/** A made-up year: quieter at weekends and in August, with some days off. */
const commits = Array.from({ length: 365 }, (_, day) => {
  const weekend = (day + 3) % 7 > 4;
  const holiday = day > 212 && day < 236;
  const wave = ((day * day) % 47) % 11;
  return {
    date: addDays("2026-01-01", day),
    value: holiday || (weekend && wave < 8) ? 0 : Math.max(0, wave - (weekend ? 7 : 1)),
  };
});

export default function CalendarHeatmapBasic() {
  return (
    <CalendarHeatmap
      data={commits}
      valueLabel={{ one: "{value} commit", other: "{value} commits" }}
      showTotal
      label="Commits in 2026"
      locale="en-US"
      className="w-full max-w-4xl"
    />
  );
}
