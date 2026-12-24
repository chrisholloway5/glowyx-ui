import { Field, FieldDescription, FieldLabel, OTPField } from "glowyx-ui";

export default function OTPFieldBasic() {
  return (
    <Field name="code">
      <FieldLabel>Verification code</FieldLabel>
      <OTPField required />
      <FieldDescription>We sent six digits to your phone.</FieldDescription>
    </Field>
  );
}
