import { ViolinChart } from "glowyx-ui";

/** Invented days: most of them near the middle, and a few that take much longer. */
const days = (count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return Math.round(middle * (part / (1 - part)) ** spread * 10) / 10;
  });

const permits = [
  ...days(70, 12, 0.18).map((value) => ({ kind: "Change of address", days: value })),
  ...days(90, 26, 0.12).map((value) => ({ kind: "Residence permit", days: value })),
  ...days(45, 34, 0.14).map((value) => ({ kind: "Building permit for a house", days: value })),
];

export default function ViolinChartHorizontal() {
  return (
    <ViolinChart
      data={permits}
      index="kind"
      valueKey="days"
      orientation="horizontal"
      inner="quartiles"
      min={0}
      valueAxis={{ title: "Days" }}
      label="Days until a decision"
      indexLabel="Request"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
