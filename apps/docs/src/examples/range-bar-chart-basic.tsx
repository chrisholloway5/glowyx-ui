import { RangeBarChart } from "glowyx-ui";

const roles = [
  { role: "Support", from: 34000, to: 46000, median: 39000 },
  { role: "Designer", from: 48000, to: 71000, median: 58000 },
  { role: "Engineer", from: 56000, to: 92000, median: 74000 },
  { role: "Product manager", from: 62000, to: 88000, median: 79000 },
  { role: "Data analyst", from: 45000, to: 66000, median: 52000 },
];

export default function RangeBarChartBasic() {
  return (
    <RangeBarChart
      data={roles}
      index="role"
      lowKey="from"
      highKey="to"
      marker={{ key: "median", label: "Median" }}
      rangeLabel="Pay"
      label="Pay by role"
      format={{ style: "currency", currency: "USD", notation: "compact" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
