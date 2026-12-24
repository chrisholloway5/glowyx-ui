"use client";

import {
  Button,
  DateField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { useState } from "react";

const closed = [{ start: "2026-12-25", end: "2026-12-27" }];

export default function DateFieldLimits() {
  const [sent, setSent] = useState("");
  return (
    <Form
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("pickup")));
      }}
    >
      <Field validationMode="onBlur">
        <FieldLabel>Pick-up day</FieldLabel>
        <DateField
          name="pickup"
          locale="en-GB"
          required
          clearable
          defaultValue="2026-12-26"
          min="2026-12-21"
          max="2027-01-31"
          isDateDisabled={closed}
          labels={{
            unavailable: "We are closed from 25 to 27 December.",
            tooEarly: (min) => `Your order is ready on ${min}.`,
            tooLate: (max) => `We keep your order until ${max}.`,
          }}
        />
        <FieldDescription>
          From 21 December to 31 January, except 25 to 27 December.
        </FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit">Save</Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent && `Saved: ${sent}`}
      </p>
    </Form>
  );
}
