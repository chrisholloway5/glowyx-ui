import { Field, FieldDescription, FieldError, FieldLabel, PhoneInput } from "glowyx-ui";

export default function PhoneInputBasic() {
  return (
    <Field name="mobile" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Mobile number</FieldLabel>
      <PhoneInput defaultCountry="GB" first={["GB", "IE"]} />
      <FieldError />
      <FieldDescription>We only text you when your parcel is close.</FieldDescription>
    </Field>
  );
}
