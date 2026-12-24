import { DensityChart } from "glowyx-ui";

/** Invented minutes: many people hardly wait, and nobody waits less than no time at all. */
const waits = Array.from({ length: 160 }, (_, i) => ({
  minutes: Math.round(-7 * Math.log(1 - (i + 0.5) / 160) * 10) / 10,
}));

export default function DensityChartLimits() {
  return (
    <DensityChart
      data={waits}
      valueKey="minutes"
      min={0}
      rug
      valueLabel="Minutes in the queue"
      label="Waiting times at the counter"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
