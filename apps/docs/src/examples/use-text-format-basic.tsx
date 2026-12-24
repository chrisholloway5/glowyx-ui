"use client";

import { Field, FieldDescription, FieldLabel, Input, useTextFormat } from "glowyx-ui";
import { useState } from "react";

const inFours = (digits: string) => digits.replace(/(.{4})(?=.)/g, "$1 ");
const twelveDigits = (text: string) => text.replace(/\D/g, "").slice(0, 12);

export default function UseTextFormatBasic() {
  const [number, setNumber] = useState("204816");
  const input = useTextFormat({
    value: number,
    onValueChange: setNumber,
    format: inFours,
    parse: twelveDigits,
  });
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Membership number</FieldLabel>
      {/* dir: the groups stay in this order on a page that is read from the right. */}
      <Input
        {...input}
        dir="ltr"
        inputMode="numeric"
        autoComplete="off"
        className="tabular-nums rtl:text-right"
      />
      <FieldDescription>
        {number.length < 12 ? `${12 - number.length} of 12 digits to go.` : `Kept as ${number}.`}
      </FieldDescription>
    </Field>
  );
}
