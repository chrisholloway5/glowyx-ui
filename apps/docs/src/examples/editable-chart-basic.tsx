import { EditableChart } from "glowyx-ui";

const plan = [
  { month: "Jan", orders: 120 },
  { month: "Feb", orders: 135 },
  { month: "Mar", orders: 160 },
  { month: "Apr", orders: 155 },
  { month: "May", orders: 180 },
  { month: "Jun", orders: 210 },
];

export default function EditableChartBasic() {
  return (
    <EditableChart
      data={plan}
      index="month"
      valueKey="orders"
      valueLabel="Orders"
      step={5}
      label="Planned orders by month"
      className="w-full max-w-lg"
    />
  );
}
