"use client";

import { AreaChart, useChartTooltip } from "glowyx-ui";

const incidents = [
  { week: "Week 1", open: 14, closed: 9 },
  { week: "Week 2", open: 11, closed: 15 },
  { week: "Week 3", open: 17, closed: 12 },
  { week: "Week 4", open: 8, closed: 18 },
];

function Report() {
  const tooltip = useChartTooltip();
  if (!tooltip) return null;
  return (
    <>
      <p className="mt-1">
        {tooltip.rows.map(({ label, text }) => `${label}: ${text}`).join(", ")}
      </p>
      <a href="#report" className="mt-1 inline-flex min-h-6 items-center underline">
        Report of {tooltip.title.toLowerCase()}
      </a>
    </>
  );
}

export default function ChartTooltipPinned() {
  return (
    <AreaChart
      data={incidents}
      index="week"
      series={[
        { key: "open", label: "Open" },
        { key: "closed", label: "Closed" },
      ]}
      tooltip={{ pinnable: true, content: <Report /> }}
      label="Incidents by week"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
