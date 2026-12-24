"use client";

import { Button, Field, FieldLabel, getInputKind, Input } from "glowyx-ui";
import { Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

const towns = ["Aldermoor", "Brackwell", "Coldharbour", "Dunmere"];

export default function UseInputKindFocus() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const id = useId();

  function toggle() {
    // Read in the handler: nothing here has to render when the hand changes.
    const kind = getInputKind();
    flushSync(() => setOpen(!open));
    // After a tap the phone's keyboard would come up and cover the list.
    if (!open && kind !== "touch") field.current?.focus();
  }

  const found = towns.filter((town) => town.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex min-h-72 w-full max-w-xs flex-col items-start gap-3">
      <Button variant="outline" aria-expanded={open} aria-controls={id} onClick={toggle}>
        <Search aria-hidden="true" />
        Find a town
      </Button>
      <div
        id={id}
        hidden={!open}
        className="w-full rounded-lg border border-border bg-card p-4 text-card-foreground"
      >
        <Field>
          <FieldLabel>Town</FieldLabel>
          <Input ref={field} type="search" value={query} onValueChange={setQuery} />
        </Field>
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {found.map((town) => (
            <li key={town}>{town}</li>
          ))}
          {found.length === 0 && <li className="text-muted-foreground">No town of that name.</li>}
        </ul>
      </div>
    </div>
  );
}
