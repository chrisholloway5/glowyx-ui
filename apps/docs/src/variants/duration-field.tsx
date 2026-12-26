import { DurationField, type DurationFieldOwnProps, Field, FieldLabel } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/duration-field.ts";

const kinds = {
  "hour-minute": { unit: "minute", units: ["hour", "minute"], length: 90 },
  "minute-second": { unit: "second", units: ["minute", "second"], length: 272 },
  "day-hour-minute": { unit: "minute", units: ["day", "hour", "minute"], length: 3150 },
} as const satisfies Record<string, DurationFieldOwnProps & { length: number }>;

export default function DurationFieldVariant({
  entry,
  units,
  size,
  state,
}: CombinationOf<typeof item>) {
  const { length, ...kind } = kinds[units];
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-56">
      <FieldLabel>Time spent</FieldLabel>
      <DurationField
        {...kind}
        entry={entry}
        size={size}
        locale="en-US"
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : length}
      />
    </Field>
  );
}
