"use client";

import {
  Field,
  FieldLabel,
  PasswordField,
  PasswordStrength,
  type PasswordStrengthRule,
} from "glowyx-ui";

const rules: PasswordStrengthRule[] = [
  { id: "capital", label: "A capital letter", test: (password) => /\p{Lu}/u.test(password) },
  { id: "digit", label: "A digit", test: (password) => /\d/.test(password) },
  { id: "sign", label: "A sign", test: (password) => /[^\p{L}\p{N}\s]/u.test(password) },
];

export default function PasswordStrengthRules() {
  return (
    <Field name="new-password" className="w-full max-w-sm">
      <FieldLabel>New password</FieldLabel>
      <PasswordField autoComplete="new-password" />
      <PasswordStrength minLength={10} rules={rules} rulesLayout="two-columns" />
    </Field>
  );
}
