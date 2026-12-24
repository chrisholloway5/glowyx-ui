"use client";

import { AvatarUpload, Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { type FormEvent, useState } from "react";

export default function AvatarUploadInAForm() {
  const [name, setName] = useState("Amara Okafor");
  const [sent, setSent] = useState("");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const picture = new FormData(event.currentTarget).get("picture") as File;
    setSent(`${name} joined with ${picture.name}, ${Math.ceil(picture.size / 1000)} KB.`);
  }

  return (
    <Form onSubmit={send} className="flex w-full max-w-sm flex-col gap-5">
      <Field name="picture">
        <FieldLabel>Your picture</FieldLabel>
        <AvatarUpload personName={name} size="xl" layout="beside" required />
        <FieldError match="valueMissing">Choose a picture, so that the team knows you.</FieldError>
      </Field>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input
          required
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Join the team</Button>
        <Button type="reset" variant="ghost">
          Start again
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {sent}
      </p>
    </Form>
  );
}
