import { RadialBarChart } from "glowyx-ui";

const goals = [
  { goal: "Move", reached: 0.86 },
  { goal: "Stand", reached: 0.75 },
  { goal: "Sleep", reached: 0.94 },
  { goal: "Drink", reached: 0.5 },
];

export default function RadialBarChartBasic() {
  return (
    <RadialBarChart
      data={goals}
      index="goal"
      series={{ key: "reached", label: "Reached" }}
      max={1}
      format={{ style: "percent" }}
      label="Goals of today"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
