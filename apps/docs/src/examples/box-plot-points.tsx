import { BoxPlot } from "glowyx-ui";

const marks = {
  Reading: [48, 55, 58, 61, 63, 64, 66, 66, 68, 69, 70, 71, 72, 72, 74, 75, 77, 79, 83, 88],
  Writing: [41, 46, 47, 52, 53, 54, 55, 57, 58, 58, 59, 61, 62, 64, 65, 67, 70, 71, 76, 81],
  Maths: [22, 38, 40, 41, 43, 44, 46, 47, 71, 73, 74, 75, 76, 77, 78, 80, 82, 85, 91, 96],
};
const results = Object.entries(marks).flatMap(([subject, list]) =>
  list.map((points) => ({ subject, points })),
);

export default function BoxPlotPoints() {
  return (
    <BoxPlot
      data={results}
      index="subject"
      valueKey="points"
      points="all"
      mean
      label="Test results by subject"
      description="In maths there are two groups with nobody between them, which the box alone hides."
      showLabel
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
