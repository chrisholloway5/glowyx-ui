import { Field, FieldDescription, FieldLabel, NativeSelect, NativeSelectOption } from "glowyx-ui";

export default function NativeSelectBasic() {
  return (
    <Field name="country" className="w-full max-w-sm">
      <FieldLabel>Country</FieldLabel>
      <NativeSelect autoComplete="country" placeholder="Choose a country">
        <NativeSelectOption value="AT">Austria</NativeSelectOption>
        <NativeSelectOption value="BR">Brazil</NativeSelectOption>
        <NativeSelectOption value="JP">Japan</NativeSelectOption>
        <NativeSelectOption value="PT">Portugal</NativeSelectOption>
        <NativeSelectOption value="ZA">South Africa</NativeSelectOption>
      </NativeSelect>
      <FieldDescription>Where we send the parcel.</FieldDescription>
    </Field>
  );
}
