import { ViolinChart } from "glowyx-ui";

/** Invented times: most of them near the middle, and a few that take much longer. */
const times = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread);
  });

const requests = [
  ...times(120, 120, 0.14).map((ms) => ({ region: "Europe", ms })),
  ...times(90, 165, 0.12).map((ms) => ({ region: "America", ms })),
  // Two data centres answer here, one near and one far.
  ...times(70, 140, 0.08).map((ms) => ({ region: "Asia", ms })),
  ...times(60, 260, 0.07).map((ms) => ({ region: "Asia", ms })),
  ...times(80, 210, 0.13).map((ms) => ({ region: "Africa", ms })),
];

export default function ViolinChartBasic() {
  return (
    <ViolinChart
      data={requests}
      index="region"
      valueKey="ms"
      format={{ style: "unit", unit: "millisecond" }}
      label="Response times by region"
      indexLabel="Region"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
