"use client";

import { Button, DateStrip, Field, FieldError, FieldLabel, Form, LocalTime } from "glowyx-ui";
import { useState } from "react";

export default function DateStripForm() {
  const [visit, setVisit] = useState<string>();
  return (
    <Form
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setVisit(String(new FormData(event.currentTarget).get("day")));
      }}
    >
      <Field name="day">
        <FieldLabel>Day of your visit</FieldLabel>
        <DateStrip required />
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Book a table
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {visit && (
          <>
            Booked for <LocalTime value={visit} dateStyle="full" />
          </>
        )}
      </p>
    </Form>
  );
}
