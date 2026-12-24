"use client";

import { CurrencyInput, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";

const languages = [
  { locale: "en-US", name: "English" },
  { locale: "de-DE", name: "German" },
  { locale: "fr-FR", name: "French" },
  { locale: "ar-EG", name: "Arabic" },
];

export default function CurrencyInputLocales() {
  const [amount, setAmount] = useState<string | null>("1234.50");
  return (
    <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
      {languages.map(({ locale, name }) => (
        <Field key={locale}>
          <FieldLabel>{name}</FieldLabel>
          <CurrencyInput currency="EUR" locale={locale} value={amount} onValueChange={setAmount} />
        </Field>
      ))}
    </div>
  );
}
