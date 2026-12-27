import { CombinedChart } from "glowyx-ui";

const quarters = [
  { quarter: "Q1", new: 34, renewed: 61, plan: 90 },
  { quarter: "Q2", new: 41, renewed: 66, plan: 100 },
  { quarter: "Q3", new: 29, renewed: 72, plan: 110 },
  { quarter: "Q4", new: 52, renewed: 79, plan: 120 },
];

export default function CombinedChartStacked() {
  return (
    <CombinedChart
      data={quarters}
      index="quarter"
      series={[
        { key: "renewed", label: "Renewed", type: "bar", stack: "contracts" },
        { key: "new", label: "New", type: "bar", stack: "contracts" },
        { key: "plan", label: "Plan", type: "line", color: "var(--foreground)" },
      ]}
      curve="step-middle"
      label="Contracts against the plan"
      className="w-full"
    />
  );
}
