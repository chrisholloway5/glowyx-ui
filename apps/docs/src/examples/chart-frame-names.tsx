"use client";

import { ChartEndLabels, ChartFrame, ChartLines, ChartPlot } from "glowyx-ui";

const weeks = [
  { week: "Week 1", oak: 1, birch: 2, maple: 3, willow: 4 },
  { week: "Week 2", oak: 1, birch: 3, maple: 2, willow: 4 },
  { week: "Week 3", oak: 2, birch: 4, maple: 1, willow: 3 },
  { week: "Week 4", oak: 3, birch: 4, maple: 1, willow: 2 },
  { week: "Week 5", oak: 2, birch: 4, maple: 1, willow: 3 },
];
const teams = [
  { key: "oak", label: "Oak" },
  { key: "birch", label: "Birch" },
  { key: "maple", label: "Maple" },
  { key: "willow", label: "Willow" },
] as const;

export default function ChartFrameNames() {
  return (
    <ChartFrame
      data={weeks}
      index="week"
      series={teams}
      min={0.5}
      max={4.5}
      valueAxis={{ reverse: true, hidden: true }}
      grid={{ lines: "none" }}
      legend={false}
      gutters={{ end: teams.map(({ label }) => label) }}
      pointer="mark"
      cursor={{ series: true }}
      tooltip={{ sort: "value" }}
      summaryText="Maple goes from third to first place, and Birch from second to last."
      label="Places in the league"
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartPlot>
        <ChartLines curve="level" points="all" strokeWidth={3} />
      </ChartPlot>
      <ChartEndLabels />
    </ChartFrame>
  );
}
