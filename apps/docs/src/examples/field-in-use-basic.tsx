"use client";

import { Button, Field, FieldInUse, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function FieldInUseBasic() {
  const [theirs, setTheirs] = useState(true);
  const [title, setTitle] = useState("Spring catalogue");
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <FieldInUse
        className="w-full"
        by={theirs ? { id: "ben", name: "Ben Okafor" } : null}
        onAsk={() => {}}
      >
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
      </FieldInUse>
      <Button size="sm" variant="outline" onClick={() => setTheirs(!theirs)}>
        {theirs ? "Ben stops" : "Ben starts"}
      </Button>
    </div>
  );
}
