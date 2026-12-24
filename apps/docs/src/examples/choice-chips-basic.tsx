import { ChoiceChip, ChoiceChips, Field, FieldLabel } from "glowyx-ui";

export default function ChoiceChipsBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>When should we call?</FieldLabel>
      <ChoiceChips defaultValue="morning">
        <ChoiceChip value="morning">Morning</ChoiceChip>
        <ChoiceChip value="noon">Around noon</ChoiceChip>
        <ChoiceChip value="afternoon">Afternoon</ChoiceChip>
        <ChoiceChip value="evening">Evening</ChoiceChip>
      </ChoiceChips>
    </Field>
  );
}
