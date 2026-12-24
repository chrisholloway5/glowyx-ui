import { BoxPlot } from "glowyx-ui";

const minutes = {
  Mornings: { before: [6, 8, 9, 11, 12, 14, 15, 18, 22], after: [3, 4, 5, 6, 6, 7, 8, 9, 12] },
  Lunch: {
    before: [12, 15, 17, 19, 22, 24, 27, 31, 38],
    after: [8, 9, 11, 12, 14, 15, 17, 19, 34],
  },
  Evenings: { before: [5, 7, 8, 9, 10, 12, 13, 15, 19], after: [4, 5, 7, 8, 9, 10, 12, 13, 16] },
};
const waits = Object.entries(minutes).flatMap(([time, periods]) =>
  Object.entries(periods).flatMap(([period, list]) => list.map((wait) => ({ time, period, wait }))),
);

export default function BoxPlotSplit() {
  return (
    <BoxPlot
      data={waits}
      index="time"
      valueKey="wait"
      split={{
        key: "period",
        series: [
          { key: "before", label: "One queue" },
          { key: "after", label: "Two queues" },
        ],
      }}
      valueAxis={{ title: "Minutes" }}
      label="Waiting time at the counter"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
