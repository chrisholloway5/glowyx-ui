import { RadarChart } from "glowyx-ui";

const scores = [
  { quality: "Sound", studio: 88, travel: 71 },
  { quality: "Comfort", studio: 62, travel: 84 },
  { quality: "Battery", studio: 55, travel: 93 },
  { quality: "Noise cancelling", studio: 48, travel: 90 },
  { quality: "Microphone", studio: 81, travel: 66 },
  { quality: "Build", studio: 90, travel: 74 },
];

export default function RadarChartComparison() {
  return (
    <RadarChart
      data={scores}
      index="quality"
      series={[
        { key: "studio", label: "Studio headphones" },
        { key: "travel", label: "Travel headphones" },
      ]}
      max={100}
      grid="circle"
      curve="smooth"
      label="Test scores of two headphones"
      locale="en-US"
      className="w-full"
    />
  );
}
