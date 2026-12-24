import { AreaChart } from "glowyx-ui";

const sales = [
  { year: "2021", shop: 820, web: 210, app: 0 },
  { year: "2022", shop: 760, web: 340, app: 60 },
  { year: "2023", shop: 690, web: 480, app: 190 },
  { year: "2024", shop: 640, web: 560, app: 380 },
  { year: "2025", shop: 580, web: 610, app: 620 },
];

export default function AreaChartPercent() {
  return (
    <AreaChart
      data={sales}
      index="year"
      series={[
        { key: "shop", label: "In the shop" },
        { key: "web", label: "On the web" },
        { key: "app", label: "In the app" },
      ]}
      layout="percent"
      fill="pattern"
      label="Where orders come from"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
