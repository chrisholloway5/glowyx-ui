"use client";

import { Button, Field, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function ButtonInAForm() {
  const [saved, setSaved] = useState("");
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(String(new FormData(event.currentTarget).get("name")));
      }}
    >
      <Field>
        <FieldLabel>Project name</FieldLabel>
        <Input name="name" defaultValue="Website" autoComplete="off" />
      </Field>
      <Button type="submit" className="self-start">
        Save project
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {saved && `Saved “${saved}”.`}
      </p>
    </form>
  );
}
