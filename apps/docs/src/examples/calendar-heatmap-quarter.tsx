import {
  addDays,
  CalendarHeatmap,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "glowyx-ui";

/** From Monday to Sunday: short runs on some days, the long one on Sunday. */
const plan = [0, 6, 3, 8, 0, 4, 13];
const runs = Array.from({ length: 92 }, (_, day) => {
  const planned = plan[(day + 3) % 7] ?? 0;
  const skipped = day % 11 === 4;
  return {
    date: addDays("2026-10-01", day),
    // The watch was at the repair shop for three days.
    value: day > 44 && day < 48 ? null : planned === 0 || skipped ? 0 : planned + (day % 5),
  };
});

export default function CalendarHeatmapQuarter() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Running</CardTitle>
        <CardDescription>October to December</CardDescription>
      </CardHeader>
      <CardContent>
        <CalendarHeatmap
          data={runs}
          valueLabel="{value} km"
          size="lg"
          today="2026-12-24"
          to="2026-12-31"
          noValueLabel="Not measured"
          label="Kilometres run each day"
          locale="en-GB"
        />
      </CardContent>
    </Card>
  );
}
