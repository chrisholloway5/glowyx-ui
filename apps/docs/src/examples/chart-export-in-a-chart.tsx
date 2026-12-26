import { AreaChart, ChartExport } from "glowyx-ui";

const days = Array.from({ length: 30 }, (_, day) => ({
  day: new Date(Date.UTC(2026, 8, 1 + day)).toISOString().slice(0, 10),
  visits: 420 + day * 9 + ((day * 47) % 110),
  signups: 40 + day + ((day * 13) % 17),
}));

export default function ChartExportInAChart() {
  return (
    <AreaChart
      data={days}
      index="day"
      indexScale="time"
      series={[
        { key: "visits", label: "Visits" },
        { key: "signups", label: "Sign-ups" },
      ]}
      legend="toggle"
      label="Visits and sign-ups in September"
      showLabel
      locale="en-US"
      className="h-80 w-full max-w-xl"
    >
      <ChartExport />
    </AreaChart>
  );
}
