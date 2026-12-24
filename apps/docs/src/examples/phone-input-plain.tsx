import { Field, FieldDescription, FieldError, FieldLabel, PhoneInput } from "glowyx-ui";

export default function PhoneInputPlain() {
  return (
    <Field name="phone" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Phone</FieldLabel>
      <PhoneInput countryDisplay="none" defaultCountry="FR" />
      <FieldError />
      <FieldDescription>
        Such as 01 23 45 67 89, or with + and its code from another country.
      </FieldDescription>
    </Field>
  );
}
