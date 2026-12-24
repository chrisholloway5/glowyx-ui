import { FieldsetLegend, RangeFilter, RangeFilterFields } from "glowyx-ui";

export default function RangeFilterOnlyFields() {
  return (
    <RangeFilter
      names={["area-from", "area-to"]}
      step={5}
      format={{ style: "unit", unit: "meter", maximumFractionDigits: 0 }}
      className="w-full max-w-64"
    >
      <FieldsetLegend>Width of the plot</FieldsetLegend>
      <RangeFilterFields />
    </RangeFilter>
  );
}
