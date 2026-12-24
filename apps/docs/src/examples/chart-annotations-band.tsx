import { AreaChart } from "glowyx-ui";

const traffic = Array.from({ length: 14 }, (_, i) => ({
  day: `2026-12-${String(i + 1).padStart(2, "0")}`,
  requests: i > 7 && i < 11 ? 140 + i * 3 : 620 + ((i * 53) % 9) * 30,
}));

export default function ChartAnnotationsBand() {
  return (
    <AreaChart
      data={traffic}
      index="day"
      indexScale="time"
      series={[{ key: "requests", label: "Requests" }]}
      annotations={[
        {
          type: "band",
          axis: "index",
          from: "2026-12-09",
          to: "2026-12-11",
          label: "Maintenance",
          tone: "warning",
        },
      ]}
      label="Requests in a second"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
