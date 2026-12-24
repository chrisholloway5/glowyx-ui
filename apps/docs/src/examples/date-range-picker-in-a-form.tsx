"use client";

import {
  Button,
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerField,
  Field,
  FieldError,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

const closed = [{ start: "2027-04-02", end: "2027-04-05" }];

export default function DateRangePickerInAForm() {
  const [sent, setSent] = useState<string | null>(null);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSent(`Asked for ${data.get("from")} to ${data.get("to")}.`);
  }

  return (
    <Form onSubmit={send} className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Holiday</FieldLabel>
        <DateRangePicker
          required
          names={["from", "to"]}
          locale="en-GB"
          // The office is closed then anyway.
          isDateDisabled={closed}
          acrossDisabled
        >
          <DateRangePickerField />
          <DateRangePickerContent />
        </DateRangePicker>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Ask for leave
      </Button>
      <p aria-live="polite" className="min-h-5 text-muted-foreground text-sm">
        {sent}
      </p>
    </Form>
  );
}
