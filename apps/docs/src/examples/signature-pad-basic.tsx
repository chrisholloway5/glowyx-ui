import { Field, FieldDescription, FieldLabel, SignaturePad } from "glowyx-ui";

export default function SignaturePadBasic() {
  return (
    <Field name="signature" className="w-full max-w-md">
      <FieldLabel>Signature</FieldLabel>
      <SignaturePad />
      <FieldDescription>You confirm that four boxes arrived undamaged.</FieldDescription>
    </Field>
  );
}
