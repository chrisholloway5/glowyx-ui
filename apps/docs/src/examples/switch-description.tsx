import { Field, FieldDescription, FieldLabel, Switch } from "glowyx-ui";

export default function SwitchDescription() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>
        <Switch name="wifi" defaultChecked /> Wi-Fi
      </FieldLabel>
      {/* A 40px switch plus the label's 8px gap: the description lines up under the label's text. */}
      <FieldDescription className="ps-12">Joins known networks automatically.</FieldDescription>
    </Field>
  );
}
