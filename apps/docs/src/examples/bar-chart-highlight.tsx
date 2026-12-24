import { BarChart } from "glowyx-ui";

const rain = [
  { month: "Jan", litres: 412 },
  { month: "Feb", litres: 388 },
  { month: "Mar", litres: 341 },
  { month: "Apr", litres: 262 },
  { month: "May", litres: 198 },
  { month: "Jun", litres: 176 },
  { month: "Jul", litres: 184 },
  { month: "Aug", litres: 287 },
  { month: "Sep", litres: 214 },
];

export default function BarChartHighlight() {
  return (
    <BarChart
      data={rain}
      index="month"
      series={[{ key: "litres", label: "Rainwater" }]}
      label="Rainwater collected by month"
      description="August brought 287 litres, over 100 more than July."
      highlight="Aug"
      format={{ style: "unit", unit: "liter" }}
      axisFormat={{}}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
