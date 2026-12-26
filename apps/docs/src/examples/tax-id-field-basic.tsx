import { Field, FieldLabel, TaxIdField } from "glowyx-ui";

export default function TaxIdFieldBasic() {
  return (
    <Field name="vat" className="w-full max-w-xs">
      <FieldLabel>VAT number</FieldLabel>
      <TaxIdField country="AT" />
    </Field>
  );
}
