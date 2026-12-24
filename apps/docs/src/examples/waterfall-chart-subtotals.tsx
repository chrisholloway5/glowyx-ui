import { WaterfallChart } from "glowyx-ui";

const statement = [
  { line: "Revenue", amount: 48200, kind: "total" },
  { line: "Cost of goods", amount: -19400 },
  { line: "Gross profit", kind: "subtotal" },
  { line: "Salaries", amount: -13800 },
  { line: "Marketing", amount: -4600 },
  { line: "Operating profit", kind: "subtotal" },
  { line: "Interest", amount: 700 },
  { line: "Taxes", amount: -2500 },
  { line: "Net profit", kind: "total" },
];

export default function WaterfallChartSubtotals() {
  return (
    <WaterfallChart
      data={statement}
      index="line"
      valueKey="amount"
      kindKey="kind"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      indexAxis={{ labels: "all" }}
      size="lg"
      label="Income statement"
      locale="en-US"
      className="w-full max-w-3xl"
    />
  );
}
