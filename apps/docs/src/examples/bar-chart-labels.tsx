import { BarChart } from "glowyx-ui";

const orders = [
  { day: "Mon", orders: 42 },
  { day: "Tue", orders: 51 },
  { day: "Wed", orders: 48 },
  { day: "Thu", orders: 60 },
  { day: "Fri", orders: 74 },
  { day: "Sat", orders: 91 },
  { day: "Sun", orders: 66 },
];

export default function BarChartLabels() {
  return (
    <BarChart
      data={orders}
      index="day"
      series={[{ key: "orders", label: "Orders" }]}
      label="Orders by weekday, with their numbers"
      labels="outside"
      valueAxis={{ hidden: true }}
      grid={{ lines: "none" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
