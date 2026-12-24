import { StackedBarChart } from "glowyx-ui";

const answers = [
  { question: "It is easy to find what I need", no: 6, rather: 14, neither: 22, yes: 61, very: 47 },
  { question: "Help came quickly", no: 11, rather: 23, neither: 31, yes: 52, very: 33 },
  { question: "The price is fair", no: 27, rather: 44, neither: 38, yes: 29, very: 12 },
  { question: "I would come back", no: 4, rather: 9, neither: 17, yes: 48, very: 72 },
];

export default function StackedBarChartSurvey() {
  return (
    <StackedBarChart
      data={answers}
      index="question"
      series={[
        { key: "no", label: "Strongly disagree" },
        { key: "rather", label: "Disagree" },
        { key: "neither", label: "Neither" },
        { key: "yes", label: "Agree" },
        { key: "very", label: "Strongly agree" },
      ]}
      layout="diverging"
      neutral="neither"
      orientation="horizontal"
      label="What visitors think"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
