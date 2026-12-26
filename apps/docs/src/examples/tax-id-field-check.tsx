"use client";

import { Field, FieldLabel, TaxIdField, type TaxIdResult } from "glowyx-ui";

// Stands in for your server, which asks the register: a browser may not.
async function check(id: string): Promise<TaxIdResult> {
  await new Promise((done) => setTimeout(done, 900));
  if (id === "ATU12345678")
    return { status: "valid", name: "Lindner Holzbau GmbH", address: "Graz" };
  return id === "ATU00000000" ? { status: "unavailable" } : { status: "invalid" };
}

export default function TaxIdFieldCheck() {
  return (
    <Field name="vat" className="w-full max-w-xs">
      <FieldLabel>VAT number</FieldLabel>
      <TaxIdField country="AT" defaultValue="ATU12345678" onCheck={check} />
    </Field>
  );
}
