import { RangeAreaChart } from "glowyx-ui";

const weeks = [
  { week: "2026-03-02", orders: 412 },
  { week: "2026-03-09", orders: 438 },
  { week: "2026-03-16", orders: 421 },
  { week: "2026-03-23", orders: 467 },
  { week: "2026-03-30", orders: 489 },
  { week: "2026-04-06", orders: 476 },
  { week: "2026-04-13", low90: 462, low50: 482, high50: 514, high90: 534 },
  { week: "2026-04-20", low90: 455, low50: 487, high50: 535, high90: 567 },
  { week: "2026-04-27", low90: 450, low50: 493, high50: 557, high90: 600 },
  { week: "2026-05-04", low90: 446, low50: 499, high50: 579, high90: 632 },
  { week: "2026-05-11", low90: 443, low50: 505, high50: 601, high90: 663 },
];

export default function RangeAreaChartFan() {
  return (
    <RangeAreaChart
      data={weeks}
      index="week"
      indexScale="time"
      ranges={[
        { key: "likely", label: "9 in 10", low: "low90", high: "high90" },
        { key: "even", label: "1 in 2", low: "low50", high: "high50" },
      ]}
      nested
      line={{ key: "orders", label: "Orders" }}
      label="Orders by week, with a forecast"
      description="After 6 April the chart shows how far the orders may lie apart: with 9 chances in 10, and with 1 in 2."
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
