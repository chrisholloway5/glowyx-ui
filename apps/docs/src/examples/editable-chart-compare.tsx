"use client";

import { EditableChart } from "glowyx-ui";
import { useState } from "react";

const quarters = [
  { quarter: "Q1", last: 42, plan: 45 },
  { quarter: "Q2", last: 51, plan: 55 },
  { quarter: "Q3", last: 47, plan: 60 },
  { quarter: "Q4", last: 63, plan: 70 },
];

export default function EditableChartCompare() {
  const [plan, setPlan] = useState<readonly (number | null)[]>(quarters.map((row) => row.plan));
  const total = plan.reduce<number>((sum, value) => sum + (value ?? 0), 0);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <EditableChart
        data={quarters}
        index="quarter"
        valueKey="plan"
        valueLabel="Plan"
        variant="bar"
        compare={{ key: "last", label: "Last year" }}
        value={plan}
        onValueChange={setPlan}
        max={100}
        label="Planned sales, in thousands"
      />
      <p className="text-muted-foreground text-sm tabular-nums">Whole year: {total} thousand</p>
    </div>
  );
}
