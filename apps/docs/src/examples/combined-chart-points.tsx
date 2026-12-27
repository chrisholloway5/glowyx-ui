import { CombinedChart } from "glowyx-ui";

const readings = [58, 61, 55, 63, 72, 70, 64, 59, 57, 66, 74, 79, 71, 68].map((value, i, all) => {
  const near = all.slice(Math.max(0, i - 2), i + 3);
  return {
    day: `2026-05-${String(i + 1).padStart(2, "0")}`,
    value,
    average: Math.round(near.reduce((sum, one) => sum + one, 0) / near.length),
  };
});

export default function CombinedChartPoints() {
  return (
    <CombinedChart
      data={readings}
      index="day"
      indexScale="time"
      series={[
        { key: "average", label: "Average of five days", type: "area" },
        { key: "value", label: "Resting pulse", type: "points" },
      ]}
      curve="smooth"
      label="Resting pulse in May"
      format={{ maximumFractionDigits: 0 }}
      className="w-full"
    />
  );
}
