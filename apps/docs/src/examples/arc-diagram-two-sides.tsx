import { ArcDiagram } from "glowyx-ui";

const chapters = Array.from({ length: 12 }, (_, i) => ({
  id: String(i + 1),
  name: `Ch. ${i + 1}`,
  group: i < 4 ? "Basics" : i < 9 ? "Practice" : "Reference",
}));

const references = [
  [1, 2],
  [1, 5],
  [2, 3],
  [2, 10],
  [3, 7],
  [4, 5],
  [5, 2],
  [6, 3],
  [6, 8],
  [7, 11],
  [8, 4],
  [9, 1],
  [9, 12],
  [10, 6],
  [12, 5],
] as const;

export default function ArcDiagramTwoSides() {
  return (
    <ArcDiagram
      nodes={chapters}
      links={references.map(([from, to]) => ({ source: String(from), target: String(to) }))}
      sides="two"
      showLabel
      label="References between chapters"
      description="Above the row, or to its right, a chapter points forward to a later one. On the other side it points back."
      indexLabel="Chapter"
      text={{ group: "Part", to: "Points to", from: "Named in" }}
      className="w-full"
    />
  );
}
