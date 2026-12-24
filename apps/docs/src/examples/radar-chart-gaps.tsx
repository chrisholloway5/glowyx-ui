import { RadarChart } from "glowyx-ui";

const survey = [
  { topic: "Workload", score: 6.1 },
  { topic: "Team", score: 8.4 },
  { topic: "Pay", score: null },
  { topic: "Growth", score: 6.9 },
  { topic: "Tools", score: 7.3 },
  { topic: "Office", score: 7.8 },
  { topic: "Leadership", score: 5.6 },
];

export default function RadarChartGaps() {
  return (
    <RadarChart
      data={survey}
      index="topic"
      series={[{ key: "score", label: "Score" }]}
      max={10}
      noValueLabel="Not asked"
      showLabel
      label="Team survey, autumn"
      description="Average score from 0 to 10. Pay was not part of this survey."
      locale="en-US"
      className="w-full"
    />
  );
}
