"use client";

import { Field, FieldDescription, FieldLabel, OTPField } from "glowyx-ui";

export default function OTPFieldRecovery() {
  return (
    <Field name="recovery-code">
      <FieldLabel>Recovery code</FieldLabel>
      <OTPField
        length={8}
        groups={[4, 4]}
        size="sm"
        validationType="alphanumeric"
        normalizeValue={(value) => value.toUpperCase()}
        autoComplete="off"
      />
      <FieldDescription>Eight letters and digits, such as K7M9-QX2P.</FieldDescription>
    </Field>
  );
}
