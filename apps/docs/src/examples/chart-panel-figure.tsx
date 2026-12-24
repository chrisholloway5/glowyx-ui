import {
  AreaChart,
  ChartPanel,
  ChartPanelContent,
  ChartPanelFooter,
  ChartPanelHeader,
  ChartPanelStat,
  ChartPanelTitle,
  Link,
  StatChange,
  StatValue,
} from "glowyx-ui";

const sales = [
  { week: "4 May", total: 8200 },
  { week: "11 May", total: 7900 },
  { week: "18 May", total: 9100 },
  { week: "25 May", total: 9800 },
  { week: "1 Jun", total: 9400 },
  { week: "8 Jun", total: 11200 },
];
const euros = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

export default function ChartPanelFigure() {
  return (
    <ChartPanel size="sm" className="w-full max-w-md">
      <ChartPanelHeader>
        <ChartPanelTitle>Sales in the shop</ChartPanelTitle>
        <ChartPanelStat size="md">
          <StatValue value={55600} format={euros} locale="en-US" />
          <StatChange value={0.084} from="on the six weeks before" locale="en-US" />
        </ChartPanelStat>
      </ChartPanelHeader>
      <ChartPanelContent>
        <AreaChart
          data={sales}
          index="week"
          series={[{ key: "total", label: "Sales" }]}
          size="sm"
          format={euros}
          label="Sales by week"
          locale="en-US"
        />
      </ChartPanelContent>
      <ChartPanelFooter>
        <span>Without VAT and gift cards</span>
        <Link href="#sales">All sales</Link>
      </ChartPanelFooter>
    </ChartPanel>
  );
}
