"use client";

import { DateTextInput, Field, FieldError, FieldLabel } from "glowyx-ui";
import { BellIcon } from "lucide-react";

export default function DateTextInputWithTime() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Remind me</FieldLabel>
      <DateTextInput
        name="reminder"
        locale="en-US"
        icon={<BellIcon />}
        withTime
        defaultTime="08:30"
        labels={{ example: (_, day) => `Try ${day} at 3pm or in 2 weeks` }}
      />
      <FieldError />
    </Field>
  );
}
