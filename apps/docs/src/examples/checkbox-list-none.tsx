import { CheckboxList, CheckboxListNone, Field, FieldDescription, FieldLabel } from "glowyx-ui";

const allergies = ["Eggs", "Fish", "Gluten", "Milk", "Mustard", "Peanuts", "Sesame", "Soya"];

export default function CheckboxListNoneExample() {
  return (
    <Field name="allergies" className="w-full max-w-md">
      <FieldLabel>Is there anything you can't eat?</FieldLabel>
      <CheckboxList
        columns={2}
        required
        options={allergies.map((name) => ({ value: name.toLowerCase(), label: name }))}
      >
        <CheckboxListNone />
      </CheckboxList>
      <FieldDescription>We pass this on to the kitchen and to nobody else.</FieldDescription>
    </Field>
  );
}
