import { SmallMultiples } from "glowyx-ui";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const regions = {
  North: [42, 45, 51, 55, 60, 66, 71, 69, 64, 58, 52, 49],
  "North East": [31, 30, 33, 36, 35, 39, 42, 44, 41, 38, 36, 35],
  "North West": [55, 53, 58, 57, 62, 61, 65, 68, 72, 75, 79, 84],
  Yorkshire: [48, 47, 45, 46, 43, 41, 40, 38, 39, 36, 35, 33],
  "East Midlands": [28, 31, 34, 33, 37, 40, 39, 43, 46, 45, 49, 52],
  "West Midlands": [39, 41, 40, 43, 44, 42, 45, 47, 46, 48, 47, 50],
  East: [22, 24, 27, 31, 36, 42, 47, 46, 40, 33, 27, 24],
  London: [88, 92, 90, 95, 97, 101, 99, 96, 104, 108, 112, 118],
  "South East": [61, 60, 64, 67, 70, 74, 78, 77, 73, 70, 66, 64],
  "South West": [35, 36, 42, 50, 58, 67, 76, 78, 63, 49, 40, 37],
  Wales: [26, 27, 26, 29, 31, 34, 37, 38, 34, 31, 29, 28],
  Scotland: [44, 43, 46, 48, 53, 57, 61, 63, 58, 54, 51, 55],
};

const orders = Object.entries(regions).flatMap(([region, counts]) =>
  counts.map((count, i) => ({ region, month: months[i] ?? "", count })),
);

export default function SmallMultiplesBasic() {
  return (
    <SmallMultiples
      data={orders}
      index="month"
      groupKey="region"
      series={[{ key: "count", label: "Orders" }]}
      label="Orders by region, 2026"
      locale="en-US"
      className="w-full"
    />
  );
}
