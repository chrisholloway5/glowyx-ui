import { LollipopChart } from "glowyx-ui";

const subjects = [
  { subject: "Biology", score: 87 },
  { subject: "Chemistry", score: 74 },
  { subject: "History", score: 91 },
  { subject: "Languages", score: 82 },
  { subject: "Mathematics", score: 68 },
  { subject: "Physics", score: 71 },
];

export default function LollipopChartInside() {
  return (
    <LollipopChart
      data={subjects}
      index="subject"
      valueKey="score"
      valueLabel="Score"
      dot="value"
      colorBy="row"
      label="Average exam score by subject"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
