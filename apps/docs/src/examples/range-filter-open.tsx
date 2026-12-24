"use client";

import { FieldsetLegend, RangeFilter, RangeFilterFields, RangeFilterSlider } from "glowyx-ui";

export default function RangeFilterOpen() {
  return (
    <RangeFilter
      defaultValue={[2000, null]}
      min={1950}
      max={2020}
      format={{ useGrouping: false }}
      labels={{
        lowest: "Earliest year",
        highest: "Latest year",
        open: (limit, end) => (end === "from" ? `Before ${limit}` : "Today"),
      }}
      className="w-full max-w-sm"
    >
      <FieldsetLegend>Year built</FieldsetLegend>
      <RangeFilterSlider />
      <RangeFilterFields />
    </RangeFilter>
  );
}
