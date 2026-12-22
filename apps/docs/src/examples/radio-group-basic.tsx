import {
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  RadioGroup,
  RadioGroupItem,
} from "glowyx-ui";

export default function RadioGroupBasic() {
  return (
    <Field className="w-full max-w-sm">
      <Fieldset render={<RadioGroup name="plan" defaultValue="pro" />}>
        <FieldsetLegend>Plan</FieldsetLegend>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="starter" /> Starter
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="pro" /> Pro
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="team" /> Team
          </FieldLabel>
        </FieldItem>
      </Fieldset>
    </Field>
  );
}
