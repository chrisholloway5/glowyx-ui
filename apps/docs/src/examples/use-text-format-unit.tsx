"use client";

import { Field, FieldLabel, Input, useTextFormat } from "glowyx-ui";

const isDigit = (char: string) => /\d/.test(char);
// Seven digits at most, and no zero in front.
const wholeNumber = (text: string) =>
  text
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, 7);

export default function UseTextFormatUnit() {
  const input = useTextFormat({
    defaultValue: "1250",
    format: (digits) => (digits ? `${Number(digits).toLocaleString("en")} km` : ""),
    parse: wholeNumber,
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
