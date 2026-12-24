import { ParetoChart } from "glowyx-ui";

const stops = [
  { cause: "Waiting for material from the warehouse", minutes: 340 },
  { cause: "Changing the tool", minutes: 215 },
  { cause: "Sensor reports a jam that isn't there", minutes: 160 },
  { cause: "Cleaning between two colours", minutes: 85 },
  { cause: "Belt slips", minutes: 40 },
  { cause: "Power cut", minutes: 20 },
];

export default function ParetoChartHorizontal() {
  return (
    <ParetoChart
      data={stops}
      index="cause"
      valueKey="minutes"
      valueLabel="Lost time"
      orientation="horizontal"
      threshold={0.75}
      labels="values"
      format={{ style: "unit", unit: "minute" }}
      label="Why the line stood still"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
