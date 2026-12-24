"use client";

import { Field, FieldLabel, Input, useTextFormat } from "glowyx-ui";

const isDigit = (char: string) => /\d/.test(char);

export default function UseTextFormatUnit() {
  const input = useTextFormat({
    defaultValue: "1250",
    format: (digits) => (digits ? `${Number(digits).toLocaleString("en")} km` : ""),
    // The letters of "km" are not the value's.
    isRaw: isDigit,
  });
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Distance driven</FieldLabel>
      <Input {...input} inputMode="numeric" placeholder="0 km" />
    </Field>
  );
}
