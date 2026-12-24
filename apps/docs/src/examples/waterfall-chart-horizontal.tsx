import { WaterfallChart } from "glowyx-ui";

const budget = [
  { group: "Budget last year", amount: 820, kind: "total" },
  { group: "Salaries and pensions", amount: 64 },
  { group: "Software and licences", amount: 38 },
  { group: "Travel and training", amount: -52 },
  { group: "Offices and energy", amount: -27 },
  { group: "Budget this year", kind: "total" },
];

export default function WaterfallChartHorizontal() {
  return (
    <WaterfallChart
      data={budget}
      index="group"
      valueKey="amount"
      kindKey="kind"
      orientation="horizontal"
      min={700}
      goodWhen="down"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      axisFormat={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Budget in thousands"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
