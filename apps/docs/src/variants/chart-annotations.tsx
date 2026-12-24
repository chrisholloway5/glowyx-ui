import { AreaChart, type ChartAnnotation } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartAnnotations from "../content/items/chart-annotations.ts";

const months = [
  { month: "Jan", sales: 42 },
  { month: "Feb", sales: 51 },
  { month: "Mar", sales: 64 },
  { month: "Apr", sales: 59 },
];

export default function ChartAnnotationsVariant({
  type,
  axis,
  tone,
}: CombinationOf<typeof chartAnnotations>) {
  const onValues = axis === "value";
  const annotation: ChartAnnotation =
    type === "line"
      ? { type, axis, at: onValues ? 70 : "Mar", label: onValues ? "Limit" : "Launch", tone }
      : type === "band"
        ? {
            type,
            axis,
            from: onValues ? 40 : "Feb",
            to: onValues ? 60 : "Mar",
            label: onValues ? "Usual" : "Sale",
            tone,
          }
        : type === "event"
          ? { type, at: "Mar", label: "Launch", icon: "flag" }
          : type === "note"
            ? { type, at: "Mar", value: 64, text: "Best month" }
            : { type };
  return (
    <AreaChart
      data={months}
      index="month"
      series={[{ key: "sales", label: "Sales" }]}
      annotations={[annotation]}
      size="sm"
      label="Sales"
      locale="en-US"
      className="w-72"
    />
  );
}
