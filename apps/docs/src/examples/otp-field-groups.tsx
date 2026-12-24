import { Field, FieldLabel, OTPField } from "glowyx-ui";

export default function OTPFieldGroups() {
  return (
    <div className="flex flex-col gap-6">
      <Field>
        <FieldLabel>With space between</FieldLabel>
        <OTPField groups={[3, 3]} defaultValue="4821" />
      </Field>
      <Field>
        <FieldLabel>Joined</FieldLabel>
        <OTPField variant="joined" groups={[3, 3]} defaultValue="4821" />
      </Field>
      <Field>
        <FieldLabel>A line for each character</FieldLabel>
        <OTPField variant="line" groups={[3, 3]} defaultValue="4821" />
      </Field>
    </div>
  );
}
