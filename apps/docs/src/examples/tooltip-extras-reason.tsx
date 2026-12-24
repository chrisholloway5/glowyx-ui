"use client";

import { Button, DisabledReason, Field, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function TooltipExtrasReason() {
  const [title, setTitle] = useState("");
  const [published, setPublished] = useState("");
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setPublished(title);
      }}
    >
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <DisabledReason reason={title.trim() === "" && "Add a title first."} side="bottom">
          <Button type="submit">Publish</Button>
        </DisabledReason>
        <output className="wrap-anywhere min-w-0 text-muted-foreground text-sm">
          {published && `“${published}” is published.`}
        </output>
      </div>
    </form>
  );
}
