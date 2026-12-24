"use client";

import { Field, FieldDescription, FieldError, FieldLabel, MaskedInput, masks } from "glowyx-ui";

export default function MaskedInputIban() {
  return (
    <Field name="iban" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>IBAN</FieldLabel>
      <MaskedInput mask={masks.iban} uppercase guide="rest" defaultValue="DE8937040044" />
      <FieldDescription>
        Two letters and up to 32 more characters: DE89 3704 0044 …
      </FieldDescription>
      <FieldError />
    </Field>
  );
}
