"use client";

import { Field, FieldLabel, SaveStatus, Switch, Textarea, useAutosave } from "glowyx-ui";
import { useState } from "react";

async function saveNote(_note: string) {
  await new Promise((resolve) => setTimeout(resolve, 700));
}

export default function SaveStatusOffline() {
  const [note, setNote] = useState("Ring at the side door. The bell in front is broken.");
  const [online, setOnline] = useState(false);
  const { status, savedAt, retry } = useAutosave({
    value: note,
    save: saveNote,
    savedAt: "2026-12-23T18:05:00Z",
    // Only to try it out here. Leave it away, and the browser says whether there is a network.
    online,
  });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>
          <Switch checked={online} onCheckedChange={setOnline} />
          Connected
        </FieldLabel>
      </Field>
      <Field name="note">
        <FieldLabel>Note for the driver</FieldLabel>
        <Textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        <SaveStatus size="sm" status={status} savedAt={savedAt} onRetry={retry} />
      </Field>
    </div>
  );
}
