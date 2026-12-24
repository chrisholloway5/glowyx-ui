"use client";

import { Checkbox, ConditionalFields, Field, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function ConditionalFieldsCheckbox() {
  const [other, setOther] = useState(true);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field name="other-address">
        <FieldLabel>
          <Checkbox checked={other} onCheckedChange={setOther} />
          Deliver to another address
        </FieldLabel>
      </Field>
      <ConditionalFields when={other}>
        <Field name="street">
          <FieldLabel>Street and number</FieldLabel>
          <Input autoComplete="shipping street-address" required />
        </Field>
        <Field name="city">
          <FieldLabel>City</FieldLabel>
          <Input autoComplete="shipping address-level2" required />
        </Field>
      </ConditionalFields>
    </div>
  );
}
