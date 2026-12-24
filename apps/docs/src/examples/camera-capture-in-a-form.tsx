"use client";

import {
  Button,
  CameraCapture,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

export default function CameraCaptureInAForm() {
  const [sent, setSent] = useState("");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const badge = data.get("badge") as File;
    setSent(`${data.get("visitor")}, with ${badge.name} of ${Math.ceil(badge.size / 1000)} KB`);
  }

  return (
    <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-5">
      <Field name="visitor">
        <FieldLabel>Name</FieldLabel>
        <Input required autoComplete="name" />
        <FieldError />
      </Field>
      <Field name="badge">
        <FieldLabel>Picture for your badge</FieldLabel>
        <CameraCapture required guide="square" />
        <FieldDescription>We delete it when you leave the building.</FieldDescription>
        <FieldError match="valueMissing">Take a photo or choose a file.</FieldError>
      </Field>
      <Button type="submit">Check in</Button>
      <p role="status" className="text-muted-foreground text-sm">
        {sent ? `Checked in: ${sent}.` : ""}
      </p>
    </form>
  );
}
