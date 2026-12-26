"use client";

import {
  Button,
  DateTimePicker,
  DateTimePickerContent,
  Field,
  FieldError,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

export default function DateTimePickerInline() {
  const [sent, setSent] = useState("");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(String(new FormData(event.currentTarget).get("reminder")));
  }

  return (
    <Form onSubmit={send} className="flex w-full max-w-116 flex-col gap-4">
      <Field name="reminder">
        <FieldLabel>Remind me</FieldLabel>
        <DateTimePicker required locale="en-US" step={5} defaultValue="2027-02-09T08:30">
          <DateTimePickerContent inline />
        </DateTimePicker>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Set reminder
      </Button>
      <p aria-live="polite" className="min-h-5 text-muted-foreground text-sm">
        {sent && `Reminder set for ${sent}.`}
      </p>
    </Form>
  );
}
