import { CombinedChart, type CombinedChartSeries } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type combinedChart from "../content/items/combined-chart.ts";

const months = [
  { month: "Jan", shop: 42, web: 31, rate: 0.021 },
  { month: "Feb", shop: 38, web: 36, rate: 0.024 },
  { month: "Mar", shop: 47, web: 44, rate: 0.023 },
  { month: "Apr", shop: 51, web: 49, rate: 0.029 },
  { month: "May", shop: 49, web: 58, rate: 0.034 },
  { month: "Jun", shop: 56, web: 66, rate: 0.033 },
];

type Mix = CombinationOf<typeof combinedChart>["mix"];
type Series = CombinedChartSeries<"shop" | "web" | "rate">;

const first: Record<Mix, Series[]> = {
  "bar and line": [{ key: "shop", label: "Shop", type: "bar" }],
  "stacked bars and line": [
    { key: "shop", label: "Shop", type: "bar", stack: "sales" },
    { key: "web", label: "Web", type: "bar", stack: "sales" },
  ],
  "area and line": [{ key: "shop", label: "Shop", type: "area" }],
  "bar and points": [{ key: "shop", label: "Shop", type: "bar" }],
};

export default function CombinedChartVariant({
  mix,
  axes,
  size,
}: CombinationOf<typeof combinedChart>) {
  const type = mix === "bar and points" ? "points" : "line";
  const second: Series =
    axes === "two"
      ? { key: "rate", label: "Rate", type, axis: "end", format: { style: "percent" } }
      : { key: "web", label: "Web", type };
  return (
    <CombinedChart
      data={months.map((month) => ({ ...month, alone: month.web }))}
      index="month"
      series={[
        ...first[mix],
        mix === "stacked bars and line" && axes === "one"
          ? { key: "alone", label: "Web alone", type }
          : second,
      ]}
      size={size}
      label="Sales"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
