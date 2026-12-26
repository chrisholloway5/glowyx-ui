import { RadialBarChart } from "glowyx-ui";

const sources = [
  { from: "Search", orders: 420 },
  { from: "Newsletter", orders: 268 },
  { from: "Friends", orders: 154 },
];
const total = sources.reduce((sum, { orders }) => sum + orders, 0);

export default function RadialBarChartCenter() {
  return (
    <RadialBarChart
      data={sources}
      index="from"
      series={{ key: "orders", label: "Orders" }}
      max={total}
      sweep={360}
      thickness="thin"
      center={{ value: String(total), label: "orders" }}
      label="Orders by source"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
