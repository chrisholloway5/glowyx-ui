import { BumpChart } from "glowyx-ui";

const years = [
  { year: "2021", train: 0.34, car: 0.41, bicycle: 0.09, bus: 0.16 },
  { year: "2022", train: 0.35, car: 0.38, bicycle: 0.12, bus: 0.15 },
  { year: "2023", train: 0.38, car: 0.33, bicycle: 0.16, bus: 0.13 },
  { year: "2024", train: 0.37, car: 0.29, bicycle: 0.22, bus: 0.12 },
  { year: "2025", train: 0.39, car: 0.23, bicycle: 0.27, bus: 0.11 },
];

export default function BumpChartRibbon() {
  return (
    <BumpChart
      data={years}
      index="year"
      series={[
        { key: "train", label: "Train" },
        { key: "car", label: "Car" },
        { key: "bicycle", label: "Bicycle" },
        { key: "bus", label: "Bus" },
      ]}
      variant="ribbon"
      format={{ style: "percent" }}
      label="How people come to work"
      className="w-full max-w-2xl"
    />
  );
}
