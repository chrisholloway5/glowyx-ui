import { BarChart } from "glowyx-ui";

const customers = [
  { month: "Jul", new: 420, returning: 310 },
  { month: "Aug", new: 455, returning: 325 },
  { month: "Sep", new: 510, returning: 350 },
  { month: "Oct", new: 480, returning: 372 },
  { month: "Nov", new: 530, returning: 390 },
  { month: "Dec", new: 610, returning: 430 },
];

export default function BarChartGrouped() {
  return (
    <BarChart
      data={customers}
      index="month"
      series={[
        { key: "new", label: "New" },
        { key: "returning", label: "Returning" },
      ]}
      label="New and returning customers by month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
