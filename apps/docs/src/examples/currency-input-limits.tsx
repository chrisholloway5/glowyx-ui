import { CurrencyInput, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function CurrencyInputLimits() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Transfer to savings</FieldLabel>
      <CurrencyInput currency="GBP" min="10" max="5000" placeholder="0.00" locale="en-GB" />
      <FieldDescription>From £10 to £5,000 a day.</FieldDescription>
      <FieldError />
    </Field>
  );
}
