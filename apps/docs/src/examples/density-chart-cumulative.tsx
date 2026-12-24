import { DensityChart } from "glowyx-ui";

/** Invented hours: most of them near the middle, and a few that take much longer. */
const hours = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread);
  });

const answers = [
  ...hours(90, 6, 0.4).map((value) => ({ team: "Billing", hours: value })),
  ...hours(120, 14, 0.35).map((value) => ({ team: "Technical", hours: value })),
];

export default function DensityChartCumulative() {
  return (
    <DensityChart
      data={answers}
      valueKey="hours"
      groupKey="team"
      type="cumulative"
      min={0}
      max={48}
      valueLabel="Hours until the first answer"
      label="Share of requests answered in time"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
