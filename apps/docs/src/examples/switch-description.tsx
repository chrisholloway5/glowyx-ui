import { Field, FieldDescription, FieldItem, FieldLabel, Switch } from "glowyx-ui";

export default function SwitchDescription() {
  return (
    <Field className="w-full max-w-sm">
      <FieldItem>
        <FieldLabel>
          <Switch name="wifi" defaultChecked /> Wi-Fi
        </FieldLabel>
        <FieldDescription>Joins known networks automatically.</FieldDescription>
      </FieldItem>
    </Field>
  );
}
