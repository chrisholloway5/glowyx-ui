import { Field, FieldLabel, TimeField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/time-field.ts";

const values = { hour: "14:00", minute: "14:30", second: "14:30:05" };

export default function TimeFieldVariant({
  size,
  granularity,
  hourCycle,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-48">
      <FieldLabel>Starts at</FieldLabel>
      <TimeField
        size={size}
        granularity={granularity}
        hourCycle={hourCycle}
        locale="en-US"
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : values[granularity]}
      />
    </Field>
  );
}
