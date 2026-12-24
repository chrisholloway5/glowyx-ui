import { EmailField, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function EmailFieldComplete() {
  return (
    <Field name="newsletter" className="w-full max-w-sm">
      <FieldLabel>Where shall we send it?</FieldLabel>
      <EmailField complete placeholder="name@example.com" />
      <FieldDescription>The providers come up when you type the @.</FieldDescription>
    </Field>
  );
}
