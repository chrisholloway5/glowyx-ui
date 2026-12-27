import { MarimekkoChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type marimekkoChart from "../content/items/marimekko-chart.ts";

const market = [
  { device: "Phones", alder: 62, birch: 48, cedar: 31 },
  { device: "Laptops", alder: 28, birch: 11, cedar: 44 },
  { device: "Tablets", alder: 24, birch: 9, cedar: 6 },
];

export default function MarimekkoChartVariant({
  orientation,
  heights,
  showValues,
  size,
  state,
}: CombinationOf<typeof marimekkoChart>) {
  return (
    <MarimekkoChart
      data={state === "empty" ? [] : market}
      index="device"
      series={[
        { key: "alder", label: "Alder" },
        { key: "birch", label: "Birch" },
        { key: "cedar", label: "Cedar" },
      ]}
      orientation={orientation}
      heights={heights}
      showValues={showValues}
      size={size}
      value={state === "selected" ? "Laptops:cedar" : undefined}
      label="Sales by device and maker"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
