"use client";

import { Button, Field, FieldError, FieldLabel, Form, Input, TaxIdField } from "glowyx-ui";
import { useState } from "react";

export default function TaxIdFieldForm() {
  const [saved, setSaved] = useState("");
  return (
    <Form
      aria-label="Company"
      className="w-full max-w-xs"
      onFormSubmit={({ company, vat }) => setSaved(`${company}, ${vat}`)}
    >
      <Field name="company">
        <FieldLabel>Company</FieldLabel>
        <Input required autoComplete="organization" defaultValue="Van Dam Fietsen" />
        <FieldError match="valueMissing">Enter the name of the company.</FieldError>
      </Field>
      <Field name="vat">
        <FieldLabel>VAT number</FieldLabel>
        <TaxIdField
          country="NL"
          required
          defaultValue="NL123456789B01"
          // Registers are down now and then. The order goes on.
          onCheck={async () => ({ status: "unavailable" })}
        />
        <FieldError match="valueMissing">Enter the VAT number of the company.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Save
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {saved && `Saved: ${saved}`}
      </p>
    </Form>
  );
}
