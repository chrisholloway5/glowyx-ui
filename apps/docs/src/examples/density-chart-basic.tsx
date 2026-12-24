import { DensityChart } from "glowyx-ui";

/** Invented times: most of them near the middle, and a few that take much longer. */
const times = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread);
  });

const requests = [
  ...times(180, 240, 0.16).map((ms) => ({ version: "Version 1", ms })),
  ...times(140, 185, 0.12).map((ms) => ({ version: "Version 2", ms })),
];

export default function DensityChartBasic() {
  return (
    <DensityChart
      data={requests}
      valueKey="ms"
      groupKey="version"
      min={0}
      valueLabel="Response time"
      format={{ style: "unit", unit: "millisecond" }}
      label="Response times of two versions"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
