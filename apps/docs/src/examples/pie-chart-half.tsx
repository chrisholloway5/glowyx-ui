import { PieChart } from "glowyx-ui";

const budget = [
  { item: "Venue", amount: 5200 },
  { item: "Food and drinks", amount: 3900 },
  { item: "Speakers", amount: 2400 },
  { item: "Printing", amount: 700 },
];

export default function PieChartHalf() {
  return (
    <PieChart
      data={budget}
      index="item"
      series={{ key: "amount", label: "Amount" }}
      shape="half"
      size="lg"
      labels="inside"
      explode={["Printing"]}
      label="Budget of the conference"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
