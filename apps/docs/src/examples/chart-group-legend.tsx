"use client";

import { AreaChart, ChartGroup, ChartLegend, useChartGroup } from "glowyx-ui";

const plans = [
  { key: "free", label: "Free" },
  { key: "team", label: "Team" },
  { key: "company", label: "Company" },
] as const;

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const rows = (free: number, team: number, company: number) =>
  months.map((month, i) => ({
    month,
    free: Math.round(free * (1 + i * 0.03 + (i % 2) * 0.05)),
    team: Math.round(team * (1 + i * 0.09)),
    company: Math.round(company * (1 + i * 0.14 - (i % 3) * 0.04)),
  }));

const charts = [
  { label: "Sign-ups", data: rows(840, 210, 40) },
  { label: "Active people", data: rows(3_900, 2_600, 1_900) },
  { label: "Questions to support", data: rows(120, 90, 70) },
  { label: "Files shared", data: rows(5_200, 9_400, 12_800) },
];

function Plans() {
  const { hiddenSeries, setHiddenSeries } = useChartGroup();
  return (
    <ChartLegend
      series={plans}
      swatch="area"
      mode="toggle"
      hidden={hiddenSeries}
      onHiddenChange={setHiddenSeries}
      label="Plans"
    />
  );
}

export default function ChartGroupLegend() {
  return (
    <ChartGroup className="@container flex w-full max-w-2xl flex-col gap-5">
      <Plans />
      <div className="grid gap-6 @lg:grid-cols-2">
        {charts.map(({ label, data }) => (
          <AreaChart
            key={label}
            data={data}
            index="month"
            series={plans}
            legend={false}
            size="sm"
            label={label}
            showLabel
            locale="en-US"
          />
        ))}
      </div>
    </ChartGroup>
  );
}
