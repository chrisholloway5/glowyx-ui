import { WaterfallChart } from "glowyx-ui";

const account = [
  { week: "Opening", amount: 1800, kind: "total" },
  { week: "Week 1", amount: -950 },
  { week: "Week 2", amount: -1400 },
  { week: "Week 3", amount: 620 },
  { week: "Week 4", amount: -480 },
  { week: "Payday", amount: 2600 },
];

export default function WaterfallChartBelowZero() {
  return (
    <WaterfallChart
      data={account}
      index="week"
      valueKey="amount"
      kindKey="kind"
      total="Closing"
      labels="running"
      upLabel="Money in"
      downLabel="Money out"
      totalSeriesLabel="Balance"
      format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
      label="Bank balance in May"
      locale="en-GB"
      className="w-full max-w-xl"
    />
  );
}
