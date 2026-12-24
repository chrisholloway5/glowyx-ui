import { Field, FieldDescription, FieldError, FieldLabel, TimeField } from "glowyx-ui";
import { ClockIcon } from "lucide-react";

export default function TimeFieldQuarters() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Appointment</FieldLabel>
      <TimeField
        name="appointment"
        locale="en-GB"
        defaultValue="10:15"
        min="09:00"
        max="17:00"
        minuteStep={15}
        strictStep
        prefix={<ClockIcon aria-hidden="true" />}
      />
      <FieldDescription>Every quarter of an hour from 09:00 to 17:00.</FieldDescription>
      <FieldError />
    </Field>
  );
}
