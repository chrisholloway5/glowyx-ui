import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  TimePicker,
  TimePickerContent,
  TimePickerField,
} from "glowyx-ui";

export default function TimePickerBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Pick-up</FieldLabel>
      <TimePicker name="pickup" locale="en-US" defaultValue="14:30">
        <TimePickerField />
        <TimePickerContent />
      </TimePicker>
      <FieldDescription>Every quarter of an hour, or type another time.</FieldDescription>
      <FieldError />
    </Field>
  );
}
