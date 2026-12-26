import {
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerField,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";

export default function DateTimePickerBasic() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Publish at</FieldLabel>
      <DateTimePicker name="publish" locale="en-GB">
        <DateTimePickerField clearable />
        <DateTimePickerContent />
      </DateTimePicker>
      <FieldDescription>Leave it empty to publish at once.</FieldDescription>
    </Field>
  );
}
