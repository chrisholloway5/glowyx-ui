import { addDays, CalendarHeatmap } from "glowyx-ui";

const kinds = [
  { key: "done", label: "Done", color: "var(--chart-1)" },
  { key: "skipped", label: "Skipped on purpose", color: "var(--chart-4)" },
  { key: "missed", label: "Missed", color: "var(--chart-2)" },
];

const habit = Array.from({ length: 92 }, (_, day) => ({
  date: addDays("2026-10-01", day),
  category: day % 7 === 3 ? "skipped" : [4, 15, 16, 33, 52, 71].includes(day) ? "missed" : "done",
}));

export default function CalendarHeatmapKinds() {
  return (
    <CalendarHeatmap
      data={habit}
      categories={kinds}
      view="months"
      size="lg"
      label="Morning stretching"
      weekStartsOn={1}
      locale="en-GB"
      className="w-full max-w-3xl"
    />
  );
}
