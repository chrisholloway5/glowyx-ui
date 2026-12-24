import { CountrySelect, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CountrySelectMultiple() {
  return (
    <Field name="countries" className="w-full max-w-sm">
      <FieldLabel>Countries you sell in</FieldLabel>
      <CountrySelect
        multiple
        showClear
        defaultValue={["PT", "ES"]}
        placeholder="Choose countries"
      />
      <FieldDescription>Prices show there with tax.</FieldDescription>
    </Field>
  );
}
