"use client";

import { DateTextInput, Field, FieldError, FieldLabel } from "glowyx-ui";

const labels = {
  example: (date: string, day: string) => `Zum Beispiel ${date} oder ${day}`,
  unreadable: (date: string, day: string) =>
    `Bitte ein Datum eingeben, zum Beispiel ${date} oder ${day}.`,
  clear: "Leeren",
};

export default function DateTextInputGerman() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs" lang="de">
      <FieldLabel>Liefertermin</FieldLabel>
      <DateTextInput
        name="delivery"
        locale="de-DE"
        defaultValue="2027-03-18"
        labels={labels}
        clearable
      />
      <FieldError />
    </Field>
  );
}
