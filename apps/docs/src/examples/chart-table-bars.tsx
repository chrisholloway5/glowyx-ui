import { ChartTable } from "glowyx-ui";

const cities = [
  { city: "Lisbon", profit: 41200, change: 8.2 },
  { city: "Porto", profit: 28900, change: -3.1 },
  { city: "Braga", profit: 12400, change: 5.6 },
  { city: "Faro", profit: -2600, change: -9.4 },
];

export default function ChartTableBars() {
  return (
    <ChartTable
      data={cities}
      index="city"
      series={[
        { key: "profit", label: "Profit" },
        {
          key: "change",
          label: "Change",
          format: { style: "unit", unit: "percent", signDisplay: "exceptZero" },
        },
      ]}
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      bars
      label="Profit by city"
      showLabel
      indexLabel="City"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
