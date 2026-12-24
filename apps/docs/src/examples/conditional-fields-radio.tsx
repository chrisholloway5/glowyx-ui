"use client";

import {
  ConditionalFields,
  Field,
  FieldDescription,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Input,
  RadioGroup,
  RadioGroupItem,
} from "glowyx-ui";
import { useState } from "react";

export default function ConditionalFieldsRadio() {
  const [by, setBy] = useState("phone");
  return (
    <Field name="contact" className="w-full max-w-sm">
      <Fieldset render={<RadioGroup value={by} onValueChange={(next) => setBy(next as string)} />}>
        <FieldsetLegend>How shall we reach you?</FieldsetLegend>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="email" /> By email
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="phone" /> By phone
          </FieldLabel>
        </FieldItem>
        <ConditionalFields when={by === "phone"}>
          <Field name="phone">
            <FieldLabel>Phone number</FieldLabel>
            <Input type="tel" autoComplete="tel" required />
            <FieldDescription>We call between 9 and 17 o’clock.</FieldDescription>
          </Field>
        </ConditionalFields>
      </Fieldset>
    </Field>
  );
}
