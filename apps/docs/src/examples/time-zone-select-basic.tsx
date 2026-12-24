import { Field, FieldDescription, FieldLabel, TimeZoneSelect } from "glowyx-ui";

export default function TimeZoneSelectBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Time zone</FieldLabel>
      <TimeZoneSelect name="timeZone" defaultValue="Europe/London" />
      <FieldDescription>Reminders are sent at nine in the morning there.</FieldDescription>
    </Field>
  );
}
