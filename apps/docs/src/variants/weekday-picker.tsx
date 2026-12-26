import { Field, FieldLabel, WeekdayPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/weekday-picker.ts";

export default function WeekdayPickerVariant({
  dayStyle,
  size,
  selection,
  state,
}: CombinationOf<typeof item>) {
  const look = { dayStyle, size, locale: "en-GB", readOnly: state === "read-only" };
  const isEmpty = state === "default";
  return (
    <Field
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      className="w-80 max-w-full"
    >
      <FieldLabel>Repeat on</FieldLabel>
      {selection === "single" ? (
        <WeekdayPicker {...look} multiple={false} defaultValue={isEmpty ? null : 1} />
      ) : (
        <WeekdayPicker {...look} defaultValue={isEmpty ? [] : [1, 3, 5]} />
      )}
    </Field>
  );
}
