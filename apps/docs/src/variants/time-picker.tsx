import {
  Field,
  FieldLabel,
  TimePicker,
  TimePickerColumns,
  TimePickerField,
  TimePickerList,
  TimePickerTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/time-picker.ts";

export default function TimePickerVariant({
  anatomy,
  hourCycle,
  size,
  state,
}: CombinationOf<typeof item>) {
  const isPart = anatomy === "list" || anatomy === "columns";
  const picker = (
    <TimePicker
      locale="en-US"
      hourCycle={hourCycle}
      now="2026-12-24T09:50:00Z"
      timeZone="UTC"
      size={size}
      step={anatomy === "columns" ? 5 : 30}
      min="08:00"
      max="18:00"
      defaultValue={state === "default" ? null : "14:30"}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
    >
      {anatomy === "field" && <TimePickerField />}
      {anatomy === "button" && <TimePickerTrigger />}
      {anatomy === "list" && <TimePickerList className="w-40" />}
      {anatomy === "columns" && <TimePickerColumns />}
    </TimePicker>
  );
  if (isPart) return picker;
  return (
    <Field invalid={state === "invalid"} className="w-48">
      <FieldLabel>Starts at</FieldLabel>
      {picker}
    </Field>
  );
}
