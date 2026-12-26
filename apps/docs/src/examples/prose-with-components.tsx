import { BarChart, Button, Prose, ProseSkip } from "glowyx-ui";

const swifts = [
  { year: "2022", nests: 14 },
  { year: "2023", nests: 19 },
  { year: "2024", nests: 23 },
  { year: "2025", nests: 31 },
];

export default function ProseWithComponents() {
  return (
    <Prose className="w-full">
      <h2>More swifts under the roofs</h2>
      <p>
        Since the boxes went up in 2021, the number of nests has more than doubled. We count them{" "}
        <a href="#how">on three evenings in June</a>.
      </p>
      <BarChart
        data={swifts}
        index="year"
        series={[{ key: "nests", label: "Nests" }]}
        label="Nests by year"
        locale="en-US"
      />
      <p>The next count needs six people with good eyes.</p>
      <Button>Join the count</Button>
      <ProseSkip className="flex gap-4 border-border border-t pt-4 text-sm">
        <a href="#counts">All counts</a>
        <a href="#boxes">Build a box</a>
      </ProseSkip>
    </Prose>
  );
}
