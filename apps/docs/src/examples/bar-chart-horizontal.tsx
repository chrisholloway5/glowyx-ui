import { BarChart } from "glowyx-ui";

const pages = [
  { page: "How to choose a kettle that suits your hob", views: 8420 },
  { page: "Which teapot keeps its heat the longest?", views: 6930 },
  { page: "Brewing loose-leaf tea, step by step", views: 4180 },
  { page: "Caring for cast iron without stripping its seasoning", views: 2740 },
  { page: "Delivery times and returns over the holidays", views: 1290 },
];

export default function BarChartHorizontal() {
  return (
    <BarChart
      data={pages}
      index="page"
      series={[{ key: "views", label: "Views" }]}
      label="Top pages by views"
      orientation="horizontal"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
