import { Histogram } from "glowyx-ui";

/** Invented: what a database counted. */
const visitors = [
  { from: 0, to: 6, count: 310 },
  { from: 6, to: 12, count: 540 },
  { from: 12, to: 18, count: 390 },
  { from: 18, to: 30, count: 1240 },
  { from: 30, to: 45, count: 2150 },
  { from: 45, to: 65, count: 1980 },
  { from: 65, to: 90, count: 870 },
];

export default function HistogramRanges() {
  return (
    <Histogram
      ranges={visitors}
      valueLabel="Age"
      countLabel="Visitors"
      label="Visitors of the lighthouse by age"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
