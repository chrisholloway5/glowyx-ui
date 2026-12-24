"use client";

import { Field, FieldLabel, Input, SaveStatus, useAutosave } from "glowyx-ui";
import { useState } from "react";

/** Stands for your server. Reject when it refuses, or the name counts as saved. */
async function saveName(_name: string) {
  await new Promise((resolve) => setTimeout(resolve, 700));
}

export default function SaveStatusField() {
  const [name, setName] = useState("Harbour Street Bakery");
  const { status, savedAt, retry } = useAutosave({
    value: name,
    save: saveName,
    savedAt: "2026-12-23T16:20:00Z",
  });
  return (
    <Field name="shop" className="w-full max-w-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <FieldLabel>Name of the shop</FieldLabel>
        <SaveStatus size="sm" status={status} savedAt={savedAt} onRetry={retry} />
      </div>
      <Input value={name} onValueChange={setName} />
    </Field>
  );
}
