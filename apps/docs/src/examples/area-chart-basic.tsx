import { AreaChart } from "glowyx-ui";

const visits = [
  { month: "Jan", search: 420, direct: 260, social: 90 },
  { month: "Feb", search: 460, direct: 250, social: 140 },
  { month: "Mar", search: 510, direct: 290, social: 180 },
  { month: "Apr", search: 490, direct: 310, social: 160 },
  { month: "May", search: 560, direct: 330, social: 210 },
  { month: "Jun", search: 640, direct: 350, social: 240 },
];

export default function AreaChartBasic() {
  return (
    <AreaChart
      data={visits}
      index="month"
      series={[
        { key: "search", label: "Search" },
        { key: "direct", label: "Direct" },
        { key: "social", label: "Social" },
      ]}
      label="Visits by source"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
