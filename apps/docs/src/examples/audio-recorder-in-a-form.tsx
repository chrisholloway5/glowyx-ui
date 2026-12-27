"use client";

import {
  AudioRecorder,
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

export default function AudioRecorderInAForm() {
  const [sent, setSent] = useState("");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const answer = data.get("answer") as File;
    setSent(`${data.get("name")}, with ${answer.name} of ${Math.ceil(answer.size / 1000)} KB`);
  }

  return (
    <Form onSubmit={send} className="flex w-full max-w-md flex-col gap-5">
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input required autoComplete="name" />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>
      <Field name="answer">
        <FieldLabel>What did you enjoy most about the course?</FieldLabel>
        <AudioRecorder required maxDuration={120} fileName="answer" />
        <FieldDescription>Only your teacher will hear it.</FieldDescription>
        <FieldError match="valueMissing">Record your answer first.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send answer
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {sent ? `Sent: ${sent}.` : ""}
      </p>
    </Form>
  );
}
