"use client";

import {
  FieldsetLegend,
  RangeFilter,
  RangeFilterFields,
  RangeFilterHistogram,
  RangeFilterSlider,
} from "glowyx-ui";

/** How many homes cost up to 20 euros a night, up to 40, and so on. */
const homes = [
  2, 5, 11, 18, 27, 34, 38, 31, 26, 22, 24, 19, 14, 12, 9, 10, 7, 5, 6, 3, 4, 2, 0, 1, 6,
];

export default function RangeFilterPrice() {
  return (
    <RangeFilter
      defaultValue={[60, 240]}
      min={0}
      max={500}
      step={10}
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      labels={{
        lowest: "Lowest price",
        highest: "Highest price",
        summary: ({ inside, total, from, to }) =>
          `${inside} of ${total} homes between ${from} and ${to}`,
      }}
      className="w-full max-w-sm"
    >
      <FieldsetLegend>Price per night</FieldsetLegend>
      <RangeFilterHistogram counts={homes} />
      <RangeFilterSlider />
      <RangeFilterFields />
    </RangeFilter>
  );
}
