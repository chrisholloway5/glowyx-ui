"use client";

import {
  FieldsetLegend,
  RangeFilter,
  RangeFilterFields,
  RangeFilterSlider,
  type RangeFilterValue,
} from "glowyx-ui";
import { useState } from "react";

const laptops = [
  { name: "Slate 13", weight: 0.9 },
  { name: "Harbour 14", weight: 1.2 },
  { name: "Harbour 16", weight: 1.7 },
  { name: "Quarry 15", weight: 2.1 },
  { name: "Quarry 17", weight: 2.8 },
];

export default function RangeFilterCommit() {
  const [[from, to], search] = useState<RangeFilterValue>([1, 2]);
  const found = laptops.filter(
    ({ weight }) => weight >= (from ?? 0) && weight <= (to ?? Number.POSITIVE_INFINITY),
  );
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <RangeFilter
        defaultValue={[1, 2]}
        // Once for each change, and not for every pixel on the way.
        onValueCommitted={search}
        min={0.5}
        max={3}
        step={0.1}
        format={{ style: "unit", unit: "kilogram", maximumFractionDigits: 1 }}
        labels={{ lowest: "Lightest", highest: "Heaviest" }}
      >
        <FieldsetLegend>Weight</FieldsetLegend>
        <RangeFilterSlider />
        <RangeFilterFields />
      </RangeFilter>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {found.length > 0 ? found.map(({ name }) => name).join(", ") : "No laptop weighs that"}
      </p>
    </div>
  );
}
