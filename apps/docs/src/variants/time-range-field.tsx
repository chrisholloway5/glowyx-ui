import { Field, FieldLabel, TimeRangeField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/time-range-field.ts";

const work = { start: "09:00", end: "17:30" };
const night = { start: "22:00", end: "06:15" };

export default function TimeRangeFieldVariant({
  size,
  hourCycle,
  duration,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Field
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      className="w-80 max-w-full"
    >
      <FieldLabel>Working hours</FieldLabel>
      <TimeRangeField
        size={size}
        locale="en-GB"
        hourCycle={hourCycle === "12" ? 12 : 24}
        showDuration={duration === "shown"}
        allowOvernight={state === "overnight"}
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : state === "overnight" ? night : work}
      />
    </Field>
  );
}
