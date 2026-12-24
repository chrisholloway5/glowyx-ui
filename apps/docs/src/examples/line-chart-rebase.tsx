import { LineChart } from "glowyx-ui";

const prices = [
  { month: "Jan", coffee: 6.9, cocoa: 9.4, tea: 3.1 },
  { month: "Feb", coffee: 7.2, cocoa: 9.1, tea: 3.1 },
  { month: "Mar", coffee: 7.6, cocoa: 8.2, tea: 3.2 },
  { month: "Apr", coffee: 7.4, cocoa: 7.9, tea: 3 },
  { month: "May", coffee: 7.9, cocoa: 8.6, tea: 2.9 },
  { month: "Jun", coffee: 8.3, cocoa: 8, tea: 3 },
  { month: "Jul", coffee: 8.1, cocoa: 7.1, tea: 3.1 },
  { month: "Aug", coffee: 8.8, cocoa: 6.6, tea: 3.2 },
];

export default function LineChartRebase() {
  return (
    <LineChart
      data={prices}
      index="month"
      series={[
        { key: "coffee", label: "Coffee" },
        { key: "cocoa", label: "Cocoa" },
        { key: "tea", label: "Tea" },
      ]}
      label="Prices per kilogram, as their change since January"
      rebase="percent"
      labels="ends"
      format={{ style: "currency", currency: "USD" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
