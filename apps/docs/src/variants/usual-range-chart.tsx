import { UsualRangeChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type usualRangeChart from "../content/items/usual-range-chart.ts";

const data = Array.from({ length: 8 * 365 + 180 }, (_, i) => ({
  date: new Date(Date.UTC(2018, 0, 1 + i)).toISOString().slice(0, 10),
  value: 100 + 40 * Math.sin((i / 365) * 2 * Math.PI) + ((i * 17) % 23),
}));
const shows = {
  all: ["band", "middle", "extremes"],
  band: ["band"],
  line: [],
} as const;

export default function UsualRangeChartVariant({
  show,
  size,
}: CombinationOf<typeof usualRangeChart>) {
  return (
    <UsualRangeChart
      data={data}
      show={shows[show]}
      size={size}
      label="Visitors"
      locale="en-US"
      className="w-72"
    />
  );
}
