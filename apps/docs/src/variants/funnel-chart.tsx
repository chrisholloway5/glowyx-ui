import { FunnelChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type funnelChart from "../content/items/funnel-chart.ts";

const steps = [
  { step: "Visited", people: 900 },
  { step: "Signed up", people: 540 },
  { step: "Paid", people: 160 },
];

export default function FunnelChartVariant({
  shape,
  orientation,
  rate,
  size,
}: CombinationOf<typeof funnelChart>) {
  return (
    <FunnelChart
      data={steps}
      index="step"
      series={{ key: "people", label: "People" }}
      shape={shape}
      orientation={orientation}
      rate={rate}
      size={size}
      label="From visit to payment"
      locale="en-US"
      className="w-116 max-w-full"
    />
  );
}
