import { Field, FieldDescription, FieldItem, FieldLabel, Switch } from "glowyx-ui";

export default function SwitchDescription() {
  return (
    <Field className="w-full max-w-sm">
      <FieldItem>
        <FieldLabel>
          {/* In a FieldItem, a Switch finds its description only by id. */}
          <Switch name="wifi" defaultChecked aria-describedby="wifi-description" /> Wi-Fi
        </FieldLabel>
        <FieldDescription id="wifi-description">
          Joins known networks automatically.
        </FieldDescription>
      </FieldItem>
    </Field>
  );
}
