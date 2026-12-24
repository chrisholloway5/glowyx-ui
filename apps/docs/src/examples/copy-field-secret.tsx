import { CopyField, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CopyFieldSecret() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>API key</FieldLabel>
      <CopyField label="API key" value="sk_example_71c0be2d9a834f2a" secret />
      <FieldDescription>It hides again after 30 seconds.</FieldDescription>
    </Field>
  );
}
