import { SunburstChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sunburstChart from "../content/items/sunburst-chart.ts";

const hours = {
  name: "Week",
  children: [
    {
      name: "Work",
      children: [
        {
          name: "Build",
          children: [
            { name: "Code", value: 14 },
            { name: "Test", value: 6 },
          ],
        },
        { name: "Talk", value: 9 },
        { name: "Plan", value: 5 },
      ],
    },
    {
      name: "Rest",
      children: [
        { name: "Sport", value: 6 },
        { name: "Books", value: 8 },
      ],
    },
    { name: "Home", value: 11 },
  ],
};

export default function SunburstChartVariant({
  labels,
  center,
  size,
  state,
}: CombinationOf<typeof sunburstChart>) {
  return (
    <SunburstChart
      data={hours}
      labels={labels}
      center={center}
      size={size}
      drill={state !== "selected"}
      defaultRootId={state === "opened" ? "/Work" : null}
      defaultValue={state === "selected" ? "/Rest" : null}
      label="Hours of a week"
      locale="en-US"
      className="w-80 max-w-full"
    />
  );
}
