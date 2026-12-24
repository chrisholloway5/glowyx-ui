import { RangeAreaChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/range-area-chart.ts";

const days = [
  { day: "Mon", value: 14, low: 10, high: 18, otherLow: 6, otherHigh: 13 },
  { day: "Tue", value: 17, low: 11, high: 20, otherLow: 10, otherHigh: 17 },
  { day: "Wed", value: 13, low: 9, high: 17, otherLow: 13, otherHigh: 21 },
  { day: "Thu", value: 19, low: 12, high: 21, otherLow: 11, otherHigh: 18 },
];
const forecast = [
  { day: "Mon", value: 12 },
  { day: "Tue", value: 15 },
  { day: "Wed", low: 11, high: 20, innerLow: 14, innerHigh: 17 },
  { day: "Thu", low: 9, high: 24, innerLow: 14, innerHigh: 19 },
];

export default function RangeAreaChartVariant({
  layout,
  curve,
  edges,
  size,
}: CombinationOf<typeof item>) {
  const shared = { curve, edges, size, locale: "en-US", className: "w-72" };
  if (layout === "fan") {
    return (
      <RangeAreaChart
        {...shared}
        data={forecast}
        index="day"
        ranges={[
          { key: "wide", label: "90%", low: "low", high: "high" },
          { key: "narrow", label: "50%", low: "innerLow", high: "innerHigh" },
        ]}
        nested
        line={{ key: "value", label: "Orders" }}
        label="Orders with a forecast"
      />
    );
  }
  const usual = { key: "usual", label: "Usual", low: "low", high: "high" } as const;
  return layout === "one band" ? (
    <RangeAreaChart
      {...shared}
      data={days}
      index="day"
      ranges={[usual]}
      line={{ key: "value", label: "Today" }}
      label="Temperature"
    />
  ) : (
    <RangeAreaChart
      {...shared}
      data={days}
      index="day"
      ranges={[
        { ...usual, label: "Coast" },
        { key: "hills", label: "Hills", low: "otherLow", high: "otherHigh" },
      ]}
      label="Temperature by place"
    />
  );
}
