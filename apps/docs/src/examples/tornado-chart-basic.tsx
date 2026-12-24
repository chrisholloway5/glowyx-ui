import { TornadoChart } from "glowyx-ui";

const assumptions = [
  { name: "Price per seat", low: 1.2, high: 1.94 },
  { name: "Customers in year one", low: 1.27, high: 1.81 },
  { name: "Share that leaves", low: 1.72, high: 1.31 },
  { name: "Salaries", low: 1.68, high: 1.39 },
  { name: "Cost of ads", low: 1.63, high: 1.42 },
  { name: "Launch month", low: 1.58, high: 1.45 },
  { name: "Hosting", low: 1.56, high: 1.49 },
  { name: "Office rent", low: 1.54, high: 1.51 },
];

export default function TornadoChartBasic() {
  return (
    <TornadoChart
      data={assumptions}
      index="name"
      lowKey="low"
      highKey="high"
      base={1.53}
      format={{ style: "currency", currency: "USD", minimumFractionDigits: 2 }}
      label="What the project is worth, in millions"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
