"use client";

import { Button, Field, FieldError, FieldLabel, Form, Rating, Textarea } from "glowyx-ui";
import { useState } from "react";

export default function RatingForm() {
  const [sent, setSent] = useState("");

  return (
    <Form<{ stars: number }>
      aria-label="Review"
      className="w-full max-w-sm"
      onFormSubmit={({ stars }) => setSent(`Thank you for your ${stars} of 5 stars.`)}
    >
      <Field name="stars">
        <FieldLabel>Your rating</FieldLabel>
        <Rating required />
        <FieldError match="valueMissing">Choose one to five stars.</FieldError>
      </Field>
      <Field name="review">
        <FieldLabel>Your review (optional)</FieldLabel>
        <Textarea />
      </Field>
      <Button type="submit" className="self-start">
        Send review
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
