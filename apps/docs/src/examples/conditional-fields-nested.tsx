import { Checkbox, ConditionalFields, Field, FieldLabel, Input, Textarea } from "glowyx-ui";

export default function ConditionalFieldsNested() {
  return (
    <form aria-label="Your visit" className="flex w-full max-w-sm flex-col gap-4">
      <Field name="guests">
        <FieldLabel>
          <Checkbox defaultChecked /> I bring somebody along
        </FieldLabel>
      </Field>
      <ConditionalFields name="guests" defaultShown>
        <Field name="guest-names">
          <FieldLabel>Their names</FieldLabel>
          <Input />
        </Field>
        <Field name="diet">
          <FieldLabel>
            <Checkbox defaultChecked />
            One of them can’t eat everything
          </FieldLabel>
        </Field>
        <ConditionalFields name="diet" defaultShown>
          <Field name="diet-details">
            <FieldLabel>What shall the kitchen leave out?</FieldLabel>
            <Textarea rows={2} />
          </Field>
        </ConditionalFields>
      </ConditionalFields>
    </form>
  );
}
