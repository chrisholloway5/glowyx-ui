import { AreaChart, ChartGroup } from "glowyx-ui";

const hours = Array.from({ length: 25 }, (_, hour) => ({
  at: `2026-11-${hour < 24 ? "12" : "13"}T${String(hour % 24).padStart(2, "0")}:00`,
  processor: Math.round(34 + 22 * Math.sin((hour - 8) / 3.8) + ((hour * 7) % 9)),
  memory: Math.round(9_200 + 210 * hour + ((hour * 13) % 7) * 90),
  requests: Math.round(41_000 + 26_000 * Math.sin((hour - 8) / 3.8) + ((hour * 11) % 6) * 1_400),
}));

const charts = [
  { key: "processor", label: "Processor", format: { style: "unit", unit: "percent" } },
  { key: "memory", label: "Memory", format: { style: "unit", unit: "megabyte" } },
  { key: "requests", label: "Requests per hour", format: undefined },
] as const;

export default function ChartGroupBasic() {
  return (
    <ChartGroup label="Server on 12 November" className="flex w-full max-w-xl flex-col gap-6">
      {charts.map(({ key, label, format }, i) => (
        <AreaChart
          key={key}
          data={hours}
          index="at"
          indexScale="time"
          series={[{ key, label, color: `var(--chart-${i + 1})` }]}
          format={format}
          size="sm"
          label={label}
          showLabel
          locale="en-US"
        />
      ))}
    </ChartGroup>
  );
}
