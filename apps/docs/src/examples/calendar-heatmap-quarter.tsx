import {
  addDays,
  CalendarHeatmap,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "glowyx-ui";

const kilometres = [5, 0, 8, 0, 6, 14, 0, 5, 0, 9, 0, 7, 16, 0, 6, 0, 8, 3, 0, 18, 0];
const runs = Array.from({ length: 92 }, (_, day) => ({
  date: addDays("2026-10-01", day),
  // The sensor was at the repair shop for three days.
  value: day > 44 && day < 48 ? null : (kilometres[(day * 5) % kilometres.length] ?? 0),
}));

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
