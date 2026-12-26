"use client";

import { Field, FieldLabel, JsonViewer, Textarea } from "glowyx-ui";
import { useState } from "react";

const start = `{
  "event": "invoice.paid",
  "invoice": 123456789012345678,
  "amount": 49.90,
  "live": yes
}`;

export default function JsonViewerInvalid() {
  const [text, setText] = useState(start);
  return (
    <div className="grid w-full max-w-lg gap-4">
      <Field>
        <FieldLabel>Webhook body</FieldLabel>
        <Textarea
          rows={6}
          dir="ltr"
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          className="font-mono text-[0.8125rem]"
        />
      </Field>
      <JsonViewer value={text} label="Webhook body as a tree" />
    </div>
  );
}
