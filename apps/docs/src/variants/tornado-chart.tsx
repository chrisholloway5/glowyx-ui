import { TornadoChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type tornadoChart from "../content/items/tornado-chart.ts";

const rows = [
  { name: "Price", low: 120, high: 190, from: "$8", to: "$12" },
  { name: "Churn", low: 170, high: 132, from: "1%", to: "4%" },
  { name: "Wages", low: 160, high: 141, from: "2%", to: "5%" },
];

export default function TornadoChartVariant({
  labels,
  measure,
  size,
  state,
}: CombinationOf<typeof tornadoChart>) {
  return (
    <TornadoChart
      data={rows}
      index="name"
      lowKey="low"
      highKey="high"
      lowInputKey="from"
      highInputKey="to"
      base={150}
      labels={labels}
      measure={measure}
      size={size}
      defaultValue={state === "selected" ? "Churn" : undefined}
      label="Profit"
      locale="en-US"
      className="w-72"
    />
  );
}
