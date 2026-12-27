"use client";

import { Field, FieldInUse, FieldLabel, Input, Textarea } from "glowyx-ui";
import { useState } from "react";

export default function FieldInUseSeveral() {
  const [name, setName] = useState("Harbour Lamp");
  const [note, setNote] = useState("Ships in two boxes.");
  const [log, setLog] = useState("Type in a field: it is claimed.");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <FieldInUse
        onClaim={() => setLog("Name claimed")}
        onRelease={(reason) => setLog(`Name let go: ${reason}`)}
      >
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
      </FieldInUse>
      <FieldInUse by={{ id: "mia", name: "Mia Larsen" }}>
        <Field>
          <FieldLabel>Note</FieldLabel>
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
      </FieldInUse>
      <p className="m-0 text-muted-foreground text-sm">{log}</p>
    </div>
  );
}
