import { CurrencySelect, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CountrySelectCurrency() {
  return (
    <div className="flex w-full max-w-md flex-wrap items-start gap-4">
      <Field name="currency" className="min-w-48 flex-1">
        <FieldLabel>Account currency</FieldLabel>
        <CurrencySelect first={["EUR", "GBP", "USD"]} defaultValue="EUR" />
        <FieldDescription>You can find it by its sign too.</FieldDescription>
      </Field>
      <Field name="fee-currency" className="w-28">
        <FieldLabel>Fees in</FieldLabel>
        <CurrencySelect display="code" defaultValue="CHF" />
      </Field>
    </div>
  );
}
