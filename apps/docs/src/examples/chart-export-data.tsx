"use client";

import { ChartExport, LineChart } from "glowyx-ui";

const weeks = [
  { week: "Week 1", hours: 212.25, budget: 230 },
  { week: "Week 2", hours: 236.5, budget: 230 },
  { week: "Week 3", hours: 241.75, budget: 230 },
  { week: "Week 4", hours: 224, budget: 230 },
];

export default function ChartExportData() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-medium text-sm">Hours worked</h3>
        <ChartExport
          data={weeks}
          columns={[
            { label: "Week", value: (row) => row.week },
            { label: "Hours", value: (row) => row.hours },
            { label: "Over budget", value: (row) => Math.max(0, row.hours - row.budget) },
          ]}
          formats={["csv", "copy-data"]}
          fileName="hours-december"
          labels={{ trigger: "Export hours" }}
        />
      </div>
      <LineChart
        data={weeks}
        index="week"
        series={[
          { key: "hours", label: "Hours" },
          { key: "budget", label: "Budget" },
        ]}
        label="Hours worked by week"
        locale="en-US"
      />
    </div>
  );
}
