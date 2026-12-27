import { SlopeChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type slopeChart from "../content/items/slope-chart.ts";

const shops = [
  { shop: "North", q1: 32, q2: 35, q3: 41, q4: 46 },
  { shop: "South", q1: 40, q2: 39, q3: 33, q4: 30 },
  { shop: "Online", q1: 21, q2: 27, q3: 26, q4: 38 },
  { shop: "Partners", q1: 26, q2: 22, q3: 28, q4: 26 },
];
const quarters = [
  { key: "q1", label: "Q1" },
  { key: "q2", label: "Q2" },
  { key: "q3", label: "Q3" },
  { key: "q4", label: "Q4" },
] as const;

export default function SlopeChartVariant({
  columns,
  labels,
  colorBy,
  state,
}: CombinationOf<typeof slopeChart>) {
  return (
    <SlopeChart
      data={shops}
      index="shop"
      columns={columns === "two" ? [quarters[0], quarters[3]] : quarters}
      labels={labels}
      colorBy={colorBy}
      highlight={state === "highlighted" ? "Online" : undefined}
      defaultValue={state === "selected" ? "Online" : undefined}
      label="Orders by shop"
      locale="en-US"
      className="w-96 max-w-[80vw]"
    />
  );
}
