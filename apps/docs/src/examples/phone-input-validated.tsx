"use client";

import { Field, FieldDescription, FieldError, FieldLabel, PhoneInput } from "glowyx-ui";

// Mobile numbers in Germany begin with 15, 16 or 17.
const isMobile = (value: string) => /^\+491[567]/.test(value);

export default function PhoneInputValidated() {
  return (
    <Field name="mobile" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Mobile number</FieldLabel>
      <PhoneInput
        defaultCountry="DE"
        countries={["DE"]}
        countryDisplay="code"
        validate={isMobile}
        labels={{
          problem: (problem) =>
            problem === "short"
              ? "Some digits are missing."
              : "Enter a German mobile number, such as 0151 23456789.",
        }}
      />
      <FieldError />
      <FieldDescription>We send a code to it, so it can&apos;t be a landline.</FieldDescription>
    </Field>
  );
}
