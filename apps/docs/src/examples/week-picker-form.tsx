"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  WeekPicker,
} from "glowyx-ui";
import { useState } from "react";

export default function WeekPickerForm() {
  const [booked, setBooked] = useState<string>();
  return (
    <Form
      className="w-full max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        setBooked(String(new FormData(event.currentTarget).get("week")));
      }}
    >
      <Field name="week">
        <FieldLabel>Cleaning week</FieldLabel>
        <WeekPicker required defaultMonth="2027-01" min="2027-01-04" max="2027-06-27" />
        <FieldDescription>From January to the end of June.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Book the week
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {booked && `Booked: ${booked}`}
      </p>
    </Form>
  );
}
