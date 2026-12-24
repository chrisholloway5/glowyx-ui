import {
  FieldsetLegend,
  RangeFilter,
  RangeFilterFields,
  RangeFilterHistogram,
  RangeFilterSlider,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/range-filter.ts";

const counts = [1, 3, 6, 11, 15, 19, 17, 13, 14, 9, 7, 4, 5, 2, 0, 1, 2, 1, 1, 4];

export default function RangeFilterVariant({
  parts,
  size,
  variant,
  state,
}: CombinationOf<typeof item>) {
  return (
    <RangeFilter
      defaultValue={[20, state === "open end" ? null : 60]}
      max={100}
      size={size}
      variant={variant}
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      className="w-56"
    >
      <FieldsetLegend>Price</FieldsetLegend>
      {parts === "all three" && (
        <RangeFilterHistogram counts={state === "empty" ? counts.map(() => 0) : counts} />
      )}
      {parts !== "fields" && <RangeFilterSlider />}
      <RangeFilterFields />
    </RangeFilter>
  );
}
