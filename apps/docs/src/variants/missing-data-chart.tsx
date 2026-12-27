import { MissingDataChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type missingDataChart from "../content/items/missing-data-chart.ts";

const rows = Array.from({ length: 90 }, (_, i) => ({
  a: i % 7 === 0 ? null : i,
  b: i > 60 ? "" : "yes",
  c: i % 7 === 0 ? null : i,
}));
const columns = [
  { id: "a", label: "Wind" },
  { id: "b", label: "Rain" },
  { id: "c", label: "Pressure" },
];

export default function MissingDataChartVariant({
  view,
  size,
}: CombinationOf<typeof missingDataChart>) {
  return (
    <MissingDataChart
      rows={rows}
      columns={columns}
      view={view}
      size={size}
      label="Gaps"
      locale="en-US"
      className="w-72"
    />
  );
}
