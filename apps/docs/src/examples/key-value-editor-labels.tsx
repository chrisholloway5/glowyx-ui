"use client";

import { Field, FieldLabel, KeyValueEditor, type KeyValuePair } from "glowyx-ui";
import { useState } from "react";

const start: KeyValuePair[] = [
  { id: "team", key: "team", value: "checkout" },
  { id: "stage", key: "stage", value: "preview" },
];

export default function KeyValueEditorLabels() {
  const [labels, setLabels] = useState(start);

  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Labels ({labels.length} of 10)</FieldLabel>
      <KeyValueEditor
        size="sm"
        max={10}
        keyLabel="Label"
        value={labels}
        onValueChange={setLabels}
        validateKey={(key) =>
          /^[a-z][a-z0-9-]*$/.test(key) ? null : "Small letters, digits and hyphens only"
        }
      />
    </Field>
  );
}
