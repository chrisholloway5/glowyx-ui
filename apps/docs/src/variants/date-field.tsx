import { DateField, Field, FieldLabel } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-field.ts";

const values = {
  month: "2026-12",
  day: "2026-12-24",
  minute: "2026-12-24T14:30",
  second: "2026-12-24T14:30:05",
};

export default function DateFieldVariant({ size, granularity, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-60">
      <FieldLabel>Delivery</FieldLabel>
      <DateField
        size={size}
        granularity={granularity}
        locale="en-GB"
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : values[granularity]}
      />
    </Field>
  );
}
