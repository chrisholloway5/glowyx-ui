import { AreaChart } from "glowyx-ui";

const sales = [
  { month: "Jan", sales: 62 },
  { month: "Feb", sales: 71 },
  { month: "Mar", sales: 84 },
  { month: "Apr", sales: 79 },
  { month: "May", sales: 93 },
  { month: "Jun", sales: 104 },
];

export default function ChartAnnotationsBasic() {
  return (
    <AreaChart
      data={sales}
      index="month"
      series={[{ key: "sales", label: "Sales" }]}
      annotations={[
        { type: "line", axis: "value", at: 120, label: "Goal: 120", tone: "success" },
        { type: "average", series: "sales" },
      ]}
      label="Sales against the goal"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
