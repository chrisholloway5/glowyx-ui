import { CopyField, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CopyFieldBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Invitation link</FieldLabel>
      <CopyField label="Invitation link" value="https://example.com/join/quiet-harbour-27" />
      <FieldDescription>Whoever opens it can join until Friday.</FieldDescription>
    </Field>
  );
}
