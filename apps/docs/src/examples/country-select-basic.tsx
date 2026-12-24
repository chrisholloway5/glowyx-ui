import { CountrySelect, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CountrySelectBasic() {
  return (
    <Field name="residence" className="w-full max-w-sm">
      <FieldLabel>Country of residence</FieldLabel>
      <CountrySelect />
      <FieldDescription>Where you live most of the year.</FieldDescription>
    </Field>
  );
}
