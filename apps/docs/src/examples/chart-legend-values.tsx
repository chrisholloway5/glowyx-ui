import { ChartLegend } from "glowyx-ui";

export default function ChartLegendValues() {
  return (
    <ChartLegend
      series={[
        { key: "rent", label: "Rent" },
        { key: "food", label: "Food" },
        { key: "travel", label: "Travel" },
      ]}
      swatch="dot"
      values={{ rent: "$1,200", food: "$480", travel: "$160" }}
      shares={{ rent: "65%", food: "26%", travel: "9%" }}
      label="Spending"
      valueLabel="Amount"
      size="md"
    />
  );
}
