"use client";

import {
  Button,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldError,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

/** Stands for your server, which knows that this day is full. */
const fullyBooked = "2027-02-12";

export default function DatePickerInAForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [booked, setBooked] = useState<string | null>(null);

  function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const day = String(new FormData(event.currentTarget).get("appointment"));
    const isFull = day === fullyBooked;
    setErrors(isFull ? { appointment: "That day is full now. Choose another." } : {});
    setBooked(isFull ? null : day);
  }

  return (
    <Form errors={errors} onSubmit={book} className="flex w-full max-w-64 flex-col gap-4">
      <Field name="appointment">
        <FieldLabel>Appointment</FieldLabel>
        <DatePicker required locale="en-GB" defaultValue={fullyBooked}>
          <DatePickerField />
          <DatePickerContent />
        </DatePicker>
        <FieldError />
      </Field>
      <Button type="submit">Book</Button>
      <p aria-live="polite" className="min-h-5 text-muted-foreground text-sm">
        {booked && `Booked for ${booked}.`}
      </p>
    </Form>
  );
}
