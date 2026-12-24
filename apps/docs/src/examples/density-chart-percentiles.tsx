import { DensityChart } from "glowyx-ui";

/** Invented times: most of them near the middle, and a few that take much longer. */
const times = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread);
  });

const loads = times(400, 820, 0.22).map((ms) => ({ ms }));

export default function DensityChartPercentiles() {
  return (
    <DensityChart
      data={loads}
      valueKey="ms"
      min={0}
      markers={["median", "p95", "p99"]}
      valueLabel="Load time"
      format={{ style: "unit", unit: "millisecond" }}
      label="Load times of the start page"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
