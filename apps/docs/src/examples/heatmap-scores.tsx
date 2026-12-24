import { Heatmap } from "glowyx-ui";

const topics = [
  { key: "speed", label: "Speed" },
  { key: "clarity", label: "Clarity" },
  { key: "help", label: "Help" },
  { key: "price", label: "Price" },
] as const;

const scores = [
  { plan: "Starter", speed: 7.8, clarity: 8.1, help: 6.4, price: 8.9 },
  { plan: "Team", speed: 8.2, clarity: 7.9, help: 7.7, price: 7.1 },
  { plan: "Business", speed: 8.6, clarity: 7.2, help: 8.8, price: 5.9 },
];

export default function HeatmapScores() {
  return (
    <Heatmap
      data={scores}
      index="plan"
      series={topics}
      showValues="always"
      cellRatio={2}
      scale={{ domain: [5, 10] }}
      format={{ minimumFractionDigits: 1 }}
      label="Survey scores by plan"
      indexLabel="Plan"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
