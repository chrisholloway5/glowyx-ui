import { CorrelationMatrix, correlations } from "glowyx-ui";

const nights = [
  { sleep: 7.5, steps: 9200, coffee: 1, mood: 8, screen: 2.1 },
  { sleep: 6.1, steps: 4100, coffee: 3, mood: 5, screen: 4.6 },
  { sleep: 8.2, steps: 7600, coffee: 1, mood: 8, screen: 2.6 },
  { sleep: 5.4, steps: 6800, coffee: 4, mood: 4, screen: 5.2 },
  { sleep: 7.0, steps: 11900, coffee: 2, mood: 7, screen: 3.0 },
  { sleep: 6.6, steps: 3900, coffee: 2, mood: 6, screen: 3.4 },
  { sleep: 7.9, steps: 5200, coffee: 0, mood: 9, screen: 1.8 },
  { sleep: 5.9, steps: 8800, coffee: 3, mood: 4, screen: 3.9 },
];

const result = correlations(
  nights,
  [
    { key: "sleep", label: "Sleep" },
    { key: "mood", label: "Mood" },
    { key: "coffee", label: "Coffee" },
    { key: "screen", label: "Screen time" },
    { key: "steps", label: "Steps" },
  ],
  { method: "spearman", test: true },
);

export default function CorrelationMatrixSignificant() {
  return (
    <CorrelationMatrix
      {...result}
      label="Eight days of one person"
      countLabel="{count} days"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
