import { DrillBarChart } from "glowyx-ui";

const words: [language: string, projects: number][] = [
  ["TypeScript", 214],
  ["Python", 187],
  ["Go", 96],
  ["Java", 88],
  ["Rust", 61],
  ["Swift", 44],
  ["Kotlin", 41],
  ["Ruby", 33],
  ["PHP", 29],
  ["Elixir", 14],
  ["Scala", 11],
  ["Dart", 9],
];

export default function DrillBarChartOthers() {
  return (
    <DrillBarChart
      data={{ name: "Projects", children: words.map(([name, value]) => ({ name, value })) }}
      maxBars={6}
      otherLabel="Other languages"
      label="Projects by language"
      valueLabel="Projects"
      className="w-full max-w-lg"
    />
  );
}
