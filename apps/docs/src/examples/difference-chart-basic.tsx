import { DifferenceChart } from "glowyx-ui";

const months = [
  { month: "Jan", actual: 82, plan: 90 },
  { month: "Feb", actual: 86, plan: 94 },
  { month: "Mar", actual: 104, plan: 98 },
  { month: "Apr", actual: 118, plan: 102 },
  { month: "May", actual: 121, plan: 107 },
  { month: "Jun", actual: 109, plan: 112 },
  { month: "Jul", actual: 101, plan: 116 },
  { month: "Aug", actual: 112, plan: 120 },
  { month: "Sep", actual: 131, plan: 125 },
];

export default function DifferenceChartBasic() {
  return (
    <DifferenceChart
      data={months}
      index="month"
      first={{ key: "actual", label: "Actual" }}
      second={{ key: "plan", label: "Plan" }}
      label="Sales against the plan"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
