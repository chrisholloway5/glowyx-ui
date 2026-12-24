"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroupInput,
  FieldLabel,
  useFieldGroup,
} from "glowyx-ui";
import { useState } from "react";

const frame =
  "relative flex h-10 w-32 items-center justify-center gap-1 rounded-md border border-input bg-background text-base shadow-xs focus-within:outline-2 focus-within:outline-transparent focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring data-invalid:border-destructive data-invalid:focus-within:ring-destructive sm:text-sm";
const part =
  "h-full w-8 bg-transparent text-center tabular-nums outline-none placeholder:text-muted-foreground";

function ExpiryDate() {
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const isMonth = Number(month) >= 1 && Number(month) <= 12;
  const isWhole = isMonth && year.length === 2;

  const group = useFieldGroup({
    name: "expires",
    required: true,
    value: isWhole ? `20${year}-${month.padStart(2, "0")}` : null,
    message:
      month && !isMonth
        ? "The month is a number from 1 to 12."
        : (month || year) && !isWhole
          ? "Enter the month and the year."
          : undefined,
  });

  return (
    <div {...group.rootProps} dir="ltr" className={frame}>
      <input
        {...group.partProps}
        aria-label="Month"
        className={part}
        inputMode="numeric"
        maxLength={2}
        placeholder="MM"
        value={month}
        onChange={(event) => setMonth(event.target.value.replace(/\D/g, ""))}
      />
      <span aria-hidden="true" className="text-muted-foreground">
        /
      </span>
      <input
        {...group.partProps}
        aria-label="Year"
        className={part}
        inputMode="numeric"
        maxLength={2}
        placeholder="YY"
        value={year}
        onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))}
      />
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
}

export default function UseFieldGroupBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Expiry date</FieldLabel>
      <ExpiryDate />
      <FieldDescription>As printed on your card.</FieldDescription>
      <FieldError />
    </Field>
  );
}
