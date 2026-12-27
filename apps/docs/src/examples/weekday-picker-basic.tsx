import { Field, FieldDescription, FieldLabel, WeekdayPicker } from "glowyx-ui";

export default function WeekdayPickerBasic() {
  return (
    <Field name="days" className="w-full max-w-sm">
      <FieldLabel>Alarm at 6:40</FieldLabel>
      <WeekdayPicker locale="en-GB" defaultValue={[1, 2, 3, 4, 5]} required />
      <FieldDescription>It rings on these days.</FieldDescription>
    </Field>
  );
}
