import { Histogram } from "glowyx-ui";

/** Invented minutes, from a middle and how far the values lie from it. */
const waits = (day: string, count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return { day, minutes: Math.round((middle + spread * Math.log(part / (1 - part))) * 10) / 10 };
  });
const queue = [...waits("Weekday", 160, 12, 1.8), ...waits("Weekend", 70, 18, 2.4)];

export default function HistogramGroups() {
  return (
    <Histogram
      data={queue}
      valueKey="minutes"
      groupKey="day"
      measure="percent"
      min={0}
      valueLabel="Minutes in the queue"
      label="Waiting times at the ferry"
      description="As a share of each group, so that the days can be compared."
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
