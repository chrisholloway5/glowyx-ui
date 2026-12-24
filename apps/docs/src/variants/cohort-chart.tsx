import { CohortChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/cohort-chart.ts";

const cohorts = [
  { label: "March", size: 640, values: [640, 390, 301, 262] },
  { label: "April", size: 712, values: [712, 463, 370] },
  { label: "May", size: 598, values: [598, 419] },
  { label: "June", size: 805, values: [805] },
];

export default function CohortChartVariant({
  show,
  average,
  showSizes,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <CohortChart
      data={state === "empty" ? [] : cohorts}
      show={show}
      average={average === "with"}
      showSizes={showSizes === "with"}
      partialLast={state === "partial"}
      defaultValue={state === "selected" ? "April" : undefined}
      size={size}
      label="Customers still active"
      locale="en-US"
      className="w-[32rem] max-w-[80vw]"
    />
  );
}
