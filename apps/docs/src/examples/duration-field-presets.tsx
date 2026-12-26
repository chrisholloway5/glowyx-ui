import { DurationField, Field, FieldError, FieldLabel } from "glowyx-ui";

export default function DurationFieldPresets() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Length of the meeting</FieldLabel>
      <DurationField
        name="minutes"
        locale="en-US"
        defaultValue={30}
        min={5}
        max={240}
        step={5}
        presets={[15, 30, 60, { value: 240, label: "Half a day" }]}
      />
      <FieldError />
    </Field>
  );
}
