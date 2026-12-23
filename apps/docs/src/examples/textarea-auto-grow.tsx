import { Field, FieldLabel, Textarea } from "glowyx-ui";

export default function TextareaAutoGrow() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Notes</FieldLabel>
      <Textarea
        autoGrow
        className="max-h-60"
        placeholder="e.g. Leave the parcel by the back door."
      />
    </Field>
  );
}
