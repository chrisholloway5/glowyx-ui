import {
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerField,
  DateTimePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-time-picker.ts";

export default function DateTimePickerVariant({
  anatomy,
  zone,
  size,
  state,
}: CombinationOf<typeof item>) {
  const hasZone = zone === "shown";
  const isPanel = anatomy === "list" || anatomy === "columns";
  return (
    <Field
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      className={isPanel ? "w-fit max-w-full" : "w-76 max-w-full"}
    >
      <FieldLabel>Delivery</FieldLabel>
      <DateTimePicker
        locale="en-GB"
        now="2026-12-10T12:00Z"
        timeZone={hasZone ? "Europe/Berlin" : undefined}
        showTimeZoneSelect={hasZone}
        defaultValue={
          state === "default" ? null : hasZone ? "2026-12-24T13:30:00Z" : "2026-12-24T14:30"
        }
      >
        {anatomy === "field" && <DateTimePickerField size={size} />}
        {anatomy === "button" && <DateTimePickerTrigger size={size} />}
        {isPanel ? (
          <DateTimePickerContent inline times={anatomy} showNow={false} />
        ) : (
          <DateTimePickerContent />
        )}
      </DateTimePicker>
    </Field>
  );
}
