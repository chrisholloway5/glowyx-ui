import {
  AreaChart,
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  ChartPanelTitle,
} from "glowyx-ui";

const visits = [
  { month: "Jan", search: 420, direct: 260 },
  { month: "Feb", search: 460, direct: 250 },
  { month: "Mar", search: 510, direct: 290 },
  { month: "Apr", search: 490, direct: 310 },
  { month: "May", search: 560, direct: 330 },
  { month: "Jun", search: 640, direct: 350 },
];

export default function ChartPanelBasic() {
  return (
    <ChartPanel className="w-full max-w-xl">
      <ChartPanelHeader>
        <ChartPanelTitle>Visits by source</ChartPanelTitle>
        <ChartPanelDescription>January to June 2026</ChartPanelDescription>
      </ChartPanelHeader>
      <ChartPanelContent>
        <AreaChart
          data={visits}
          index="month"
          series={[
            { key: "search", label: "Search" },
            { key: "direct", label: "Direct" },
          ]}
          label="Visits by source"
          locale="en-US"
        />
      </ChartPanelContent>
    </ChartPanel>
  );
}
