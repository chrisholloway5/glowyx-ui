import { AreaChart } from "glowyx-ui";

const guests = [
  { month: "May", thisYear: 1240, lastYear: 980 },
  { month: "Jun", thisYear: 1780, lastYear: 1510 },
  { month: "Jul", thisYear: 2310, lastYear: 2150 },
  { month: "Aug", thisYear: 2190, lastYear: 2260 },
  { month: "Sep", thisYear: 1620, lastYear: 1390 },
  { month: "Oct", thisYear: 1130, lastYear: 870 },
];

export default function AreaChartOverlaid() {
  return (
    <AreaChart
      data={guests}
      index="month"
      series={[
        { key: "thisYear", label: "This year" },
        { key: "lastYear", label: "Last year" },
      ]}
      layout="overlaid"
      curve="smooth"
      tooltip={{ compare: "lastYear" }}
      label="Guests, this year and last year"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
