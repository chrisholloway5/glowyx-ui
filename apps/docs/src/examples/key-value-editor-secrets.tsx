"use client";

import { Button, Field, FieldDescription, FieldLabel, Form, KeyValueEditor } from "glowyx-ui";
import { useState } from "react";

// What the server sends: it says that there is a token, and never which.
const saved = [
  { id: "v1", key: "REGION", value: "eu-north-1" },
  { id: "v2", key: "API_TOKEN", value: "", locked: true, secret: true },
  { id: "v3", key: "WEBHOOK_KEY", value: "hush-7f3a", secret: true },
];

export default function KeyValueEditorSecrets() {
  const [message, setMessage] = useState("A set value is replaced as a whole.");

  return (
    <Form
      className="w-full max-w-xl items-start"
      onSubmit={(event) => {
        event.preventDefault();
        setMessage("Saved.");
      }}
    >
      <Field className="w-full">
        <FieldLabel>Secrets and variables</FieldLabel>
        <KeyValueEditor name="variables" secrets="optional" defaultValue={saved} />
        <FieldDescription aria-live="polite">{message}</FieldDescription>
      </Field>
      <Button type="submit">Save</Button>
    </Form>
  );
}
