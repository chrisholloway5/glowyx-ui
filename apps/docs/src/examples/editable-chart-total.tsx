import { EditableChart } from "glowyx-ui";

const budget = [
  { team: "Design", amount: 18000 },
  { team: "Product", amount: 32000 },
  { team: "Sales", amount: 26000 },
  { team: "Support", amount: 14000 },
  { team: "Rent", amount: 10000 },
];

export default function EditableChartTotal() {
  return (
    <EditableChart
      data={budget}
      index="team"
      valueKey="amount"
      valueLabel="Budget"
      variant="bar"
      step={500}
      max={40000}
      keepTotal
      locked={["Rent"]}
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      label="Budget by team"
      className="w-full max-w-lg"
    />
  );
}
