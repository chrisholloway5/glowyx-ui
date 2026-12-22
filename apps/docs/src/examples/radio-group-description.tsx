import {
  Field,
  FieldDescription,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  RadioGroup,
  RadioGroupItem,
} from "glowyx-ui";

export default function RadioGroupDescription() {
  return (
    <Field className="w-full max-w-sm">
      <Fieldset render={<RadioGroup name="storage" defaultValue="ssd" />}>
        <FieldsetLegend>Storage</FieldsetLegend>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="ssd" /> SSD
          </FieldLabel>
          <FieldDescription>Faster, and costs more per gigabyte.</FieldDescription>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <RadioGroupItem value="hdd" /> HDD
          </FieldLabel>
          <FieldDescription>Slower, and holds more for the price.</FieldDescription>
        </FieldItem>
      </Fieldset>
    </Field>
  );
}
