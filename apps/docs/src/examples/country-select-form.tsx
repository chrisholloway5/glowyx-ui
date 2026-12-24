"use client";

import { Button, CountrySelect, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { useState } from "react";

export default function CountrySelectForm() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Address"
      className="w-full max-w-sm"
      onFormSubmit={({ country }) => setSent(`The server gets country=${country}.`)}
    >
      <Field name="street">
        <FieldLabel>Street and number</FieldLabel>
        <Input required autoComplete="street-address" />
        <FieldError match="valueMissing">Enter your street.</FieldError>
      </Field>
      <Field name="country">
        <FieldLabel>Country</FieldLabel>
        <CountrySelect required />
        <FieldError match="valueMissing">Choose your country.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Save address
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
