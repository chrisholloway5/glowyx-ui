import { AreaChart, ChartZoom } from "glowyx-ui";

const minutes = Array.from({ length: 181 }, (_, minute) => ({
  at: new Date(Date.UTC(2026, 4, 9, 14, minute)).toISOString(),
  answer: Math.round(
    120 +
      14 * Math.sin(minute / 9) +
      ((minute * 11) % 17) +
      (minute > 96 && minute < 109 ? 340 : 0),
  ),
}));

export default function ChartZoomSelect() {
  return (
    <AreaChart
      data={minutes}
      index="at"
      indexScale="time"
      series={[{ key: "answer", label: "Answer time", color: "var(--chart-5)" }]}
      format={{ style: "unit", unit: "millisecond" }}
      label="Answer time of the shop on 9 May"
      description="Drag over the peak to look closer."
      showLabel
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartZoom drag="select" />
    </AreaChart>
  );
}
