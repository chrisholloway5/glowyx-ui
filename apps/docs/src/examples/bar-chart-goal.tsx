import { BarChart } from "glowyx-ui";

const regions = [
  { region: "North", deals: 64, goal: 55 },
  { region: "South", deals: 41, goal: 50 },
  { region: "East", deals: 38, goal: 38 },
  { region: "West", deals: 52, goal: 60 },
];

export default function BarChartGoal() {
  return (
    <BarChart
      data={regions}
      index="region"
      series={[{ key: "deals", label: "Deals" }]}
      goalKey="goal"
      label="Deals by region against their goals"
      orientation="horizontal"
      track
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
