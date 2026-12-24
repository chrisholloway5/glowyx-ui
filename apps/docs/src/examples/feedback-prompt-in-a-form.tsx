"use client";

import {
  Button,
  FeedbackScale,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function FeedbackPromptInAForm() {
  const [sent, setSent] = useState(false);

  return (
    <Form<{ room: number; again: "up" | "down"; note: string }>
      aria-label="Your stay"
      className="w-full max-w-md"
      onFormSubmit={() => setSent(true)}
    >
      <Field name="room">
        <FieldLabel>How was your room?</FieldLabel>
        <FeedbackScale scale="faces" required />
        <FieldError match="valueMissing">Choose the face that fits.</FieldError>
      </Field>
      <Field name="again">
        <FieldLabel>Would you stay with us again?</FieldLabel>
        <FeedbackScale />
        <FieldDescription>You can leave this out.</FieldDescription>
      </Field>
      <Field name="note">
        <FieldLabel>Anything we should know?</FieldLabel>
        <Textarea />
      </Field>
      <Button type="submit" className="self-start">
        Send
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent && "Thank you. We hope to see you again."}
      </p>
    </Form>
  );
}
