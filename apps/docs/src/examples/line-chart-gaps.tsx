import { LineChart } from "glowyx-ui";

const subscribers = [
  { date: "1 Dec", net: 14 },
  { date: "2 Dec", net: 9 },
  { date: "3 Dec", net: -3 },
  { date: "4 Dec", net: -6 },
  { date: "5 Dec", net: null },
  { date: "6 Dec", net: 5 },
  { date: "7 Dec", net: null },
  { date: "8 Dec", net: 8 },
  { date: "9 Dec", net: 12 },
  { date: "10 Dec", net: -2 },
  { date: "11 Dec", net: 7 },
  { date: "12 Dec", net: 15 },
  { date: "13 Dec", net: 11 },
  { date: "14 Dec", net: 18 },
];

export default function LineChartGaps() {
  return (
    <LineChart
      data={subscribers}
      index="date"
      series={[{ key: "net", label: "Net subscribers", area: true }]}
      label="Net subscribers per day"
      curve="linear"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
