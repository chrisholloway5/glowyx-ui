"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  readSpamTrap,
  SpamTrap,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

const reasons = {
  filled: "the hidden field was filled in",
  "too-fast": "it took less than three seconds",
  "no-script": "nobody knows how long it took",
};

export default function SpamTrapInAForm() {
  const [verdict, setVerdict] = useState("");

  return (
    <Form
      aria-label="Write to us"
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        // Your server does this with what it receives. Here you see at once what it would say.
        const { verdict, reasons: why } = readSpamTrap(new FormData(event.currentTarget));
        const because = why.map((reason) => reasons[reason]).join(", ");
        setVerdict(verdict === "human" ? "Sent by a person." : `Perhaps a robot: ${because}.`);
      }}
    >
      <SpamTrap />
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" required />
        <FieldError>Enter an address like you@example.com.</FieldError>
      </Field>
      <Field name="message">
        <FieldLabel>Message</FieldLabel>
        <Textarea required />
        <FieldError>Write a few words.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send message
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {verdict}
      </p>
    </Form>
  );
}
