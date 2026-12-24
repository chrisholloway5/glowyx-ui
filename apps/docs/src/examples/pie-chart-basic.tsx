import { PieChart } from "glowyx-ui";

const sources = [
  { source: "Search", orders: 420 },
  { source: "Newsletter", orders: 260 },
  { source: "Direct", orders: 190 },
  { source: "Partner shops", orders: 130 },
];

export default function PieChartBasic() {
  return (
    <PieChart
      data={sources}
      index="source"
      series={{ key: "orders", label: "Orders" }}
      label="Where orders come from"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
