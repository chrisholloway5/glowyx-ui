import { ViolinChart } from "glowyx-ui";

/** Invented times: most of them near the middle, and a few that take much longer. */
const times = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread);
  });

const pages = [
  { page: "Start", old: 640, new: 510 },
  { page: "Search", old: 880, new: 560 },
  { page: "Cart", old: 720, new: 690 },
];
const loads = pages.flatMap(({ page, old, new: next }) => [
  ...times(80, old, 0.13).map((ms) => ({ page, version: "old", ms })),
  ...times(80, next, 0.1).map((ms) => ({ page, version: "new", ms })),
]);

export default function ViolinChartSplit() {
  return (
    <ViolinChart
      data={loads}
      index="page"
      valueKey="ms"
      split={{
        key: "version",
        series: [
          { key: "old", label: "Version 1" },
          { key: "new", label: "Version 2" },
        ],
      }}
      format={{ style: "unit", unit: "millisecond" }}
      label="Load times before and after"
      indexLabel="Page"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
