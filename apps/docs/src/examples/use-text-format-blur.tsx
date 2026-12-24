"use client";

import { Field, FieldDescription, FieldLabel, Input, useTextFormat } from "glowyx-ui";

// The last three belong together, so the space has its place only once the postcode is complete.
const postcode = (raw: string) => (raw.length > 4 ? `${raw.slice(0, -3)} ${raw.slice(-3)}` : raw);

export default function UseTextFormatBlur() {
  const input = useTextFormat({
    defaultValue: "SW1A2AA",
    format: postcode,
    parse: (text) =>
      text
        .replace(/[^a-z\d]/gi, "")
        .slice(0, 7)
        .toUpperCase(),
    when: "blur",
  });
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Postcode</FieldLabel>
      <Input {...input} autoComplete="postal-code" autoCapitalize="characters" />
      <FieldDescription>Type it as you like. It is put right when you leave.</FieldDescription>
    </Field>
  );
}
