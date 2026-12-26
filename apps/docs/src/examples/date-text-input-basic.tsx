import { DateTextInput, Field, FieldError, FieldLabel } from "glowyx-ui";

export default function DateTextInputBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Due date</FieldLabel>
      <DateTextInput name="due" locale="en-GB" clearable />
      <FieldError />
    </Field>
  );
}
