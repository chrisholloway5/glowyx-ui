import { ViolinChart } from "glowyx-ui";

/** Invented results: most of them near the middle, and a few far from it. */
const results = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(Math.min(100, middle + spread * Math.log(part / (1 - part))));
  });

const tests = [
  ...results(60, 58, 7).map((points) => ({ course: "Evening", points })),
  ...results(75, 71, 6).map((points) => ({ course: "Weekend", points })),
  ...results(8, 66, 6).map((points) => ({ course: "Summer", points })),
];

export default function ViolinChartHalf() {
  return (
    <ViolinChart
      data={tests}
      index="course"
      valueKey="points"
      half
      max={100}
      label="Test results by course"
      indexLabel="Course"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
