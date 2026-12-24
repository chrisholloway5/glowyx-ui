import { WaterfallChart } from "glowyx-ui";

const estimate = [
  { change: "First estimate", days: 64, kind: "total" },
  { change: "Reuse the old forms", days: -14 },
  { change: "Import from a file", days: 9 },
  { change: "Drop the phone app", days: -21 },
  { change: "Review by a lawyer", days: 0 },
  { change: "Two more testers", days: -6 },
];

export default function WaterfallChartGoodWhenDown() {
  return (
    <WaterfallChart
      data={estimate}
      index="change"
      valueKey="days"
      kindKey="kind"
      total="Agreed"
      goodWhen="down"
      upLabel="More work"
      downLabel="Less work"
      totalSeriesLabel="Estimate"
      format={{ style: "unit", unit: "day" }}
      indexAxis={{ labels: "all" }}
      label="How the estimate shrank"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
