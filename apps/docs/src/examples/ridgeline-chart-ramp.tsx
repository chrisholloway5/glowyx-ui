import { RidgelineChart } from "glowyx-ui";

/** Invented hours of rain in a week, for five towns. */
const towns = [
  { town: "Bramley", middle: 6, spread: 0.3 },
  { town: "Corrie", middle: 9, spread: 0.26 },
  { town: "Dunmere", middle: 14, spread: 0.2 },
  { town: "Elsworth", middle: 11, spread: 0.22 },
  { town: "Farrow", middle: 19, spread: 0.16 },
];
const weeks = towns.flatMap(({ town, middle, spread }) =>
  Array.from({ length: 52 }, (_, i) => {
    const part = (i + 0.5) / 52;
    return { town, hours: Math.round(middle * (part / (1 - part)) ** spread * 10) / 10 };
  }),
);

export default function RidgelineChartRamp() {
  return (
    <RidgelineChart
      data={weeks}
      index="town"
      valueKey="hours"
      fill="ramp"
      min={0}
      rowHeight="lg"
      valueLabel="Hours of rain in a week"
      label="Rain in five towns"
      indexLabel="Town"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
