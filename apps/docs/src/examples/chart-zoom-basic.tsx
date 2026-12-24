import { AreaChart, ChartZoom } from "glowyx-ui";

const year = Array.from({ length: 365 }, (_, day) => ({
  day: new Date(Date.UTC(2025, 0, 1 + day)).toISOString().slice(0, 10),
  power: Math.max(
    0,
    Math.round(
      (15 - 11 * Math.cos(((day + 10) / 365) * 2 * Math.PI) - ((day * 37) % 13) * 0.7) * 10,
    ) / 10,
  ),
}));

export default function ChartZoomBasic() {
  return (
    <AreaChart
      data={year}
      index="day"
      indexScale="time"
      series={[{ key: "power", label: "Solar power" }]}
      label="Solar power of the year in kWh"
      showLabel
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartZoom />
    </AreaChart>
  );
}
