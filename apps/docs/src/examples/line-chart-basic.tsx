import { LineChart } from "glowyx-ui";

const visits = [
  { date: "1 Dec", visitors: 320 },
  { date: "2 Dec", visitors: 340 },
  { date: "3 Dec", visitors: 310 },
  { date: "4 Dec", visitors: 390 },
  { date: "5 Dec", visitors: 420 },
  { date: "6 Dec", visitors: 380 },
  { date: "7 Dec", visitors: 290 },
  { date: "8 Dec", visitors: 270 },
  { date: "9 Dec", visitors: 360 },
  { date: "10 Dec", visitors: 410 },
  { date: "11 Dec", visitors: 440 },
  { date: "12 Dec", visitors: 470 },
  { date: "13 Dec", visitors: 430 },
  { date: "14 Dec", visitors: 480 },
];

export default function LineChartBasic() {
  return (
    <LineChart
      data={visits}
      index="date"
      series={[{ key: "visitors", label: "Visitors" }]}
      label="Visitors per day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
