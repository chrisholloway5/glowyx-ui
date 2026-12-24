import { StackedBarChart } from "glowyx-ui";

const visits = [
  { region: "North America", phone: 5200, computer: 6100, tablet: 700 },
  { region: "Europe", phone: 7400, computer: 5900, tablet: 900 },
  { region: "South America", phone: 3900, computer: 1200, tablet: 200 },
  { region: "Asia and the Pacific", phone: 9800, computer: 2700, tablet: 500 },
];

export default function StackedBarChartPercent() {
  return (
    <StackedBarChart
      data={visits}
      index="region"
      series={[
        { key: "phone", label: "Phone" },
        { key: "computer", label: "Computer" },
        { key: "tablet", label: "Tablet" },
      ]}
      layout="percent"
      orientation="horizontal"
      labels="parts"
      label="Visits by device, in shares of each region"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
