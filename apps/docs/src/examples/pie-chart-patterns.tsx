import { PieChart } from "glowyx-ui";

const answers = [
  { answer: "Very happy", people: 48 },
  { answer: "Happy", people: 31 },
  { answer: "Neither", people: 13 },
  { answer: "Unhappy", people: 8 },
];

export default function PieChartPatterns() {
  return (
    <PieChart
      data={answers}
      index="answer"
      series={{ key: "people", label: "Answers" }}
      patterns
      label="How happy are you with the new office?"
      showLabel
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
