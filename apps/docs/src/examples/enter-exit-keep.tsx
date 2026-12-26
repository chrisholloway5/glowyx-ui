"use client";

import { Button, EnterExit, Field, FieldLabel, Input } from "glowyx-ui";
import { useId, useState } from "react";

export default function EnterExitKeep() {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <div className="flex min-h-36 w-full max-w-sm flex-col items-start gap-4">
      <Button
        variant="outline"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        A note for the courier
      </Button>
      <EnterExit id={id} show={open} variant="drop" keepMounted className="w-full">
        <Field>
          <FieldLabel>Where to leave the parcel</FieldLabel>
          <Input defaultValue="Behind the blue door" />
        </Field>
      </EnterExit>
    </div>
  );
}
