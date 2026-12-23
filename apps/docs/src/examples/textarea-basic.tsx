import { Field, FieldDescription, FieldLabel, Textarea } from "glowyx-ui";

export default function TextareaBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Message</FieldLabel>
      <Textarea rows={4} placeholder="e.g. Can I change my delivery date?" />
      <FieldDescription>We reply within one working day.</FieldDescription>
    </Field>
  );
}
