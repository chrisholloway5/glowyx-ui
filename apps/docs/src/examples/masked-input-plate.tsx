import { Field, FieldDescription, FieldError, FieldLabel, MaskedInput } from "glowyx-ui";

export default function MaskedInputPlate() {
  return (
    <Field name="plate" validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Registration number</FieldLabel>
      <MaskedInput
        mask="aa00 aaa"
        uppercase
        guide="full"
        incompleteLabel="A registration number has seven characters."
      />
      <FieldDescription>Seven characters, such as AB12 CDE.</FieldDescription>
      <FieldError />
    </Field>
  );
}
