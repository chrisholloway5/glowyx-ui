import { RidgelineChart } from "glowyx-ui";

/** Invented minutes: most of them near the middle, and a few that take much longer. */
const minutes = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread * 10) / 10;
  });

const visits = [
  ...minutes(80, 14, 0.2).map((value) => ({ day: "Monday", minutes: value })),
  ...minutes(75, 16, 0.2).map((value) => ({ day: "Tuesday", minutes: value })),
  ...minutes(90, 21, 0.18).map((value) => ({ day: "Wednesday", minutes: value })),
  ...minutes(85, 18, 0.22).map((value) => ({ day: "Thursday", minutes: value })),
  ...minutes(110, 27, 0.17).map((value) => ({ day: "Friday", minutes: value })),
  // Open for an hour only: too few for a curve.
  ...minutes(6, 11, 0.25).map((value) => ({ day: "Saturday", minutes: value })),
];

export default function RidgelineChartMedian() {
  return (
    <RidgelineChart
      data={visits}
      index="day"
      valueKey="minutes"
      median
      overlap={1.2}
      min={0}
      valueLabel="Minutes"
      label="Time spent at the clinic by day"
      indexLabel="Day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
