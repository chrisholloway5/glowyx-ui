import {
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  ChartPanelTitle,
  ChartTable,
  LineChart,
} from "glowyx-ui";

const water = [
  { month: "Jan", lake: 4.1, river: 3.2 },
  { month: "Feb", lake: 4.3, river: 3.9 },
  { month: "Mar", lake: 5.8, river: 6.4 },
  { month: "Apr", lake: 8.9, river: 9.1 },
  { month: "May", lake: 13.2, river: 12.7 },
  { month: "Jun", lake: 18.4, river: 16.5 },
  { month: "Jul", lake: 21.6, river: 18.8 },
  { month: "Aug", lake: 21.9, river: 18.6 },
  { month: "Sep", lake: 18.7, river: 15.4 },
  { month: "Oct", lake: 14.2, river: 11.8 },
  { month: "Nov", lake: 9.6, river: 7.3 },
  { month: "Dec", lake: 6.0, river: 4.5 },
];

/** What the chart and the table have in common. */
const figures = {
  data: water,
  index: "month",
  series: [
    { key: "lake", label: "Lake" },
    { key: "river", label: "River" },
  ],
  format: { style: "unit", unit: "celsius", minimumFractionDigits: 1 },
  label: "Water temperature",
  indexLabel: "Month",
  locale: "en-US",
} as const;

export default function ChartPanelTable() {
  return (
    <ChartPanel table={<ChartTable {...figures} swatch="line" />} className="w-full max-w-xl">
      <ChartPanelHeader>
        <ChartPanelTitle>Water temperature</ChartPanelTitle>
        <ChartPanelDescription>Mean of each month in 2025, one metre deep</ChartPanelDescription>
      </ChartPanelHeader>
      <ChartPanelContent>
        <LineChart {...figures} legend="toggle" />
      </ChartPanelContent>
    </ChartPanel>
  );
}
