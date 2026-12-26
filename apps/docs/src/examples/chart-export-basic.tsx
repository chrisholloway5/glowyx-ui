import {
  BarChart,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartExport,
} from "glowyx-ui";

const months = [
  { month: "Jan", online: 18_240.5, shop: 12_610 },
  { month: "Feb", online: 19_875, shop: 11_940.25 },
  { month: "Mar", online: 22_410.75, shop: 13_305 },
  { month: "Apr", online: 21_060, shop: 14_120.5 },
  { month: "May", online: 24_980.25, shop: 13_890 },
  { month: "Jun", online: 27_315, shop: 15_470.75 },
];

export default function ChartExportBasic() {
  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>Revenue</CardTitle>
        <CardDescription>January to June</CardDescription>
        <CardAction>
          <ChartExport data={months} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <BarChart
          data={months}
          index="month"
          series={[
            { key: "online", label: "Online" },
            { key: "shop", label: "In the shop" },
          ]}
          label="Revenue by month"
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          locale="en-US"
        />
      </CardContent>
    </Card>
  );
}
