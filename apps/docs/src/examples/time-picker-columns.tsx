import {
  Field,
  FieldError,
  FieldLabel,
  TimePicker,
  TimePickerContent,
  TimePickerField,
} from "glowyx-ui";

export default function TimePickerColumnsExample() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Alarm</FieldLabel>
      <TimePicker name="alarm" locale="en-US" step={1} defaultValue="06:42">
        <TimePickerField />
        <TimePickerContent />
      </TimePicker>
      <FieldError />
    </Field>
  );
}
