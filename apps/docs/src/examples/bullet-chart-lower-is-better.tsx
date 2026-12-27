import { BulletChart } from "glowyx-ui";

const service = [
  { name: "Answer time", unit: "minutes", value: 14, target: 20, ranges: [20, 40, 60] },
  {
    name: "Open tickets",
    unit: "at the end of the day",
    value: 46,
    target: 30,
    ranges: [30, 50, 80],
  },
];

export default function BulletChartLowerIsBetter() {
  return (
    <BulletChart
      label="Support today"
      data={service}
      index="name"
      detailKey="unit"
      valueKey="value"
      targetKey="target"
      bandsKey="ranges"
      lowerIsBetter
      orientation="vertical"
      indexLabel="Measure"
      locale="en-US"
    />
  );
}
