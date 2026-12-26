"use client";

import { Button, Field, FieldError, FieldLabel, Form, SplitInput } from "glowyx-ui";
import { useState } from "react";

const channels = [
  { value: "search", label: "Search" },
  { value: "social", label: "Social media" },
  { value: "events", label: "Events", description: "Booked until June" },
  { value: "print", label: "Print" },
];

export default function SplitInputBudget() {
  const [saved, setSaved] = useState(false);
  return (
    <Form className="w-full max-w-lg" onFormSubmit={() => setSaved(true)}>
      <Field name="budget">
        <FieldLabel>Marketing budget</FieldLabel>
        <SplitInput
          name="budget"
          items={channels}
          defaultValue={{ search: 40, social: 25 }}
          onValueChange={() => setSaved(false)}
          required
        />
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        {saved ? "Saved" : "Save"}
      </Button>
    </Form>
  );
}
