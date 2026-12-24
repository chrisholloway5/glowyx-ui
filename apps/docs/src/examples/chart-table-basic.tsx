import { ChartTable } from "glowyx-ui";

const visits = [
  { month: "January", search: 420, direct: 260, social: 90 },
  { month: "February", search: 460, direct: null, social: 140 },
  { month: "March", search: 510, direct: 290, social: 180 },
  { month: "April", search: 490, direct: 310, social: 160 },
];

export default function ChartTableBasic() {
  return (
    <ChartTable
      data={visits}
      index="month"
      series={[
        { key: "search", label: "Search" },
        { key: "direct", label: "Direct" },
        { key: "social", label: "Social" },
      ]}
      label="Visits by source"
      indexLabel="Month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
