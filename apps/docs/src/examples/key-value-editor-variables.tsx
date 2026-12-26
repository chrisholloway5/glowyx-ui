"use client";

import { Button, Field, FieldDescription, FieldLabel, KeyValueEditor } from "glowyx-ui";
import { type FormEvent, useState } from "react";

const variables = [
  { id: "port", key: "PORT", value: "3000" },
  { id: "url", key: "PUBLIC_URL", value: "https://shop.example.com" },
  { id: "level", key: "LOG_LEVEL", value: "info" },
];

export default function KeyValueEditorVariables() {
  const [message, setMessage] = useState("Paste a whole .env file into any name.");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const names = [...new FormData(event.currentTarget).keys()];
    const count = names.filter((name) => name.endsWith(".key")).length;
    setMessage(count === 1 ? "1 variable was saved." : `${count} variables were saved.`);
  }

  return (
    <form className="flex w-full max-w-xl flex-col items-start gap-4" onSubmit={save}>
      <Field className="w-full">
        <FieldLabel>Environment variables</FieldLabel>
        <KeyValueEditor name="variables" defaultValue={variables} />
        <FieldDescription aria-live="polite">{message}</FieldDescription>
      </Field>
      <Button type="submit">Save</Button>
    </form>
  );
}
