import { DateRangeField, Field, FieldLabel } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-range-field.ts";

const values = {
  month: { start: "2027-03", end: "2027-05" },
  day: { start: "2027-03-18", end: "2027-03-23" },
  minute: { start: "2027-03-18T14:00", end: "2027-03-23T10:30" },
};

export default function DateRangeFieldVariant({
  size,
  granularity,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-72">
      <FieldLabel>Your stay</FieldLabel>
      <DateRangeField
        size={size}
        granularity={granularity}
        locale="en-GB"
        locked={state === "locked" ? "start" : undefined}
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : values[granularity]}
      />
    </Field>
  );
}
