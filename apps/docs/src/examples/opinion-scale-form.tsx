"use client";

import { Button, Field, FieldError, FieldLabel, Form, OpinionScale } from "glowyx-ui";
import { useState } from "react";

export default function OpinionScaleForm() {
  const [sent, setSent] = useState("");

  return (
    <Form<{ effort: number | "none" }>
      aria-label="Your visit"
      className="w-full max-w-lg"
      onFormSubmit={({ effort }) =>
        setSent(effort === "none" ? "Thank you." : `Thank you. You gave ${effort} of 10.`)
      }
    >
      <Field name="effort">
        <FieldLabel>How easy was it to get an appointment?</FieldLabel>
        <OpinionScale
          required
          allowNone
          noneLabel="I didn't make one"
          startLabel="Very hard"
          endLabel="Very easy"
        />
        <FieldError match="valueMissing">
          Choose a number, or say that you didn't make one.
        </FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
