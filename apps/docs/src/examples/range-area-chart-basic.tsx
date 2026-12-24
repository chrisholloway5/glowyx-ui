import { RangeAreaChart } from "glowyx-ui";

const months = [
  { month: "Jan", low: -1, high: 5, year: 4.1 },
  { month: "Feb", low: 0, high: 7, year: 5.2 },
  { month: "Mar", low: 3, high: 11, year: 6.4 },
  { month: "Apr", low: 6, high: 15, year: 11.8 },
  { month: "May", low: 10, high: 19, year: 17.6 },
  { month: "Jun", low: 13, high: 23, year: 24.3 },
  { month: "Jul", low: 15, high: 25, year: 26.1 },
  { month: "Aug", low: 15, high: 24, year: 22.7 },
  { month: "Sep", low: 11, high: 20, year: 16.9 },
  { month: "Oct", low: 7, high: 15, year: 12.2 },
  { month: "Nov", low: 3, high: 9, year: 7.8 },
  { month: "Dec", low: 0, high: 6, year: 3.5 },
];

export default function RangeAreaChartBasic() {
  return (
    <RangeAreaChart
      data={months}
      index="month"
      ranges={[{ key: "usual", label: "Usual", low: "low", high: "high" }]}
      line={{ key: "year", label: "This year" }}
      label="Mean temperature by month"
      format={{ style: "unit", unit: "celsius" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
