import {
  DatePicker,
  DatePickerContent,
  DatePickerField,
  DatePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-picker.ts";

export default function DatePickerVariant({ anatomy, size, state }: CombinationOf<typeof item>) {
  return (
    <Field
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      // An open one keeps room for its calendar.
      className={state === "open" ? "mb-88 w-56" : "w-56"}
    >
      <FieldLabel>Delivery</FieldLabel>
      <DatePicker
        locale="en-GB"
        timeZone="UTC"
        now="2026-12-10T12:00Z"
        readOnly={state === "read-only"}
        defaultValue={state === "default" ? null : "2026-12-24"}
        defaultOpen={state === "open"}
      >
        {anatomy === "field" ? <DatePickerField size={size} /> : <DatePickerTrigger size={size} />}
        <DatePickerContent />
      </DatePicker>
    </Field>
  );
}
