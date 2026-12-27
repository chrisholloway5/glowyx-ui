import { Field, FieldLabel, PasswordField, PasswordStrength } from "glowyx-ui";

export default function PasswordStrengthBasic() {
  return (
    <Field name="new-password" className="w-full max-w-sm">
      <FieldLabel>New password</FieldLabel>
      <PasswordField autoComplete="new-password" />
      <PasswordStrength />
    </Field>
  );
}
