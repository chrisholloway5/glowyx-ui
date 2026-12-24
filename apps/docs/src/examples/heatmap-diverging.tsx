import { Heatmap } from "glowyx-ui";

const quarters = [
  { key: "q1", label: "Q1" },
  { key: "q2", label: "Q2" },
  { key: "q3", label: "Q3" },
  { key: "q4", label: "Q4" },
] as const;

const change = [
  { region: "North", q1: 0.04, q2: 0.09, q3: 0.12, q4: 0.18 },
  { region: "East", q1: -0.02, q2: 0.01, q3: 0.03, q4: 0.06 },
  { region: "South", q1: -0.11, q2: -0.16, q3: -0.08, q4: -0.03 },
  { region: "West", q1: 0.07, q2: 0.02, q3: -0.04, q4: null },
];

export default function HeatmapDiverging() {
  return (
    <Heatmap
      data={change}
      index="region"
      series={quarters}
      scale={{ type: "diverging" }}
      showValues="always"
      cellRatio={2}
      columnGroups={[
        { label: "First half", span: 2 },
        { label: "Second half", span: 2 },
      ]}
      format={{ style: "percent", signDisplay: "exceptZero" }}
      label="Sales against last year"
      indexLabel="Region"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
