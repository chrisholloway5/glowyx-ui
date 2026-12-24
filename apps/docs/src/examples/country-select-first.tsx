import { CountrySelect, Field, FieldLabel } from "glowyx-ui";

export default function CountrySelectFirst() {
  return (
    <Field name="country" className="w-full max-w-sm">
      <FieldLabel>Deliver to</FieldLabel>
      <CountrySelect first={["GB", "IE", "FR"]} exclude={["AQ", "BV", "HM"]} defaultValue="IE" />
    </Field>
  );
}
