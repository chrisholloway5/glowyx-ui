"use client";

import { Checkbox, Field, FieldLabel, Fieldset, FieldsetLegend, PasswordField } from "glowyx-ui";
import { useState } from "react";

export default function PasswordFieldControlled() {
  const [shown, setShown] = useState(false);
  return (
    <Fieldset className="w-full max-w-sm gap-4">
      <FieldsetLegend>Change your password</FieldsetLegend>
      <Field name="current">
        <FieldLabel>Current password</FieldLabel>
        <PasswordField revealed={shown} onRevealedChange={setShown} />
      </Field>
      <Field name="new">
        <FieldLabel>New password</FieldLabel>
        <PasswordField autoComplete="new-password" revealed={shown} onRevealedChange={setShown} />
      </Field>
      <Field>
        <FieldLabel>
          <Checkbox checked={shown} onCheckedChange={setShown} />
          Show both passwords
        </FieldLabel>
      </Field>
    </Fieldset>
  );
}
