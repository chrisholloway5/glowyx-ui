import { CurrencyInput, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CurrencyInputBasic() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Price</FieldLabel>
      <CurrencyInput currency="EUR" defaultValue="1234.50" locale="en-IE" />
      <FieldDescription>With VAT, as customers see it.</FieldDescription>
    </Field>
  );
}
