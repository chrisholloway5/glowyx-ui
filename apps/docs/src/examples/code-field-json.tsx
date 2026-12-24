"use client";

import { Button, CodeField, Field, FieldDescription, FieldLabel, Form, jsonRules } from "glowyx-ui";
import { useState } from "react";

const start = `{
  "region": "eu-west",
  "replicas": 3
  "limits": { "memory": "512 MB", "cpu": 0.5 }
}`;

export default function CodeFieldJson() {
  const [saved, setSaved] = useState(false);
  return (
    <Form className="w-full max-w-lg" onFormSubmit={() => setSaved(true)}>
      <Field name="settings">
        <FieldLabel>Settings of the service</FieldLabel>
        <CodeField
          {...jsonRules}
          required
          defaultValue={start}
          onValueChange={() => setSaved(false)}
        />
        <FieldDescription>JSON. It is tidied when you leave the field.</FieldDescription>
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit">Save settings</Button>
        <span role="status" className="text-muted-foreground text-sm">
          {saved ? "Saved" : ""}
        </span>
      </div>
    </Form>
  );
}
