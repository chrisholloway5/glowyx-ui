"use client";

import { DateField, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";

const languages = [
  { locale: "en-GB", label: "Date" },
  { locale: "de-DE", label: "Datum" },
  { locale: "ko-KR", label: "날짜" },
  { locale: "ar-EG", label: "التاريخ" },
];

export default function DateFieldLocales() {
  const [date, setDate] = useState<string | null>("2026-12-24");
  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      {languages.map(({ locale, label }) => (
        <Field key={locale} lang={locale} dir={locale === "ar-EG" ? "rtl" : "ltr"}>
          <FieldLabel>{label}</FieldLabel>
          <DateField locale={locale} value={date} onValueChange={setDate} />
        </Field>
      ))}
    </div>
  );
}
