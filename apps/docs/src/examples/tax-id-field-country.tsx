"use client";

import {
  type CountryCode,
  CountrySelect,
  Field,
  FieldLabel,
  TaxIdField,
  taxIdFormat,
} from "glowyx-ui";
import { useState } from "react";

export default function TaxIdFieldCountry() {
  const [country, setCountry] = useState<CountryCode | null>("DE");
  const format = country ? taxIdFormat(country) : null;
  return (
    <div className="flex w-full max-w-xs flex-col gap-6">
      <Field name="country">
        <FieldLabel>Country</FieldLabel>
        <CountrySelect
          value={country}
          onValueChange={setCountry}
          first={["DE", "GR", "CH", "AU", "BR", "US"]}
        />
      </Field>
      {country && format ? (
        <Field name="tax-id">
          <FieldLabel>
            {format.label} ({format.localName})
          </FieldLabel>
          <TaxIdField country={country} />
        </Field>
      ) : (
        <p className="text-muted-foreground text-sm">We need no tax number for this country.</p>
      )}
    </div>
  );
}
