"use client";

import {
  estimatePassword,
  Field,
  FieldLabel,
  type PasswordEstimate,
  PasswordField,
  PasswordStrengthMeter,
  PasswordStrengthRules,
} from "glowyx-ui";
import { useState } from "react";

export default function PasswordStrengthParts() {
  // What is known about the password, and not the password.
  const [estimate, setEstimate] = useState<PasswordEstimate | null>(null);
  return (
    <Field name="new-password" className="w-full max-w-sm">
      <FieldLabel>New password</FieldLabel>
      <PasswordStrengthRules size="sm" mfa />
      <PasswordField
        autoComplete="new-password"
        onValueChange={(password) => setEstimate(password ? estimatePassword(password) : null)}
      />
      <PasswordStrengthMeter
        size="sm"
        score={estimate?.score ?? null}
        advice={estimate ? estimate.advice : "Your phone is asked for as well."}
      />
    </Field>
  );
}
