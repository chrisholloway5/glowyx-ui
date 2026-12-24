"use client";

import { Button, Field, FieldLabel, Input, useEnterExit } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseEnterExitBasic() {
  const [saved, setSaved] = useState("Garden house");
  const [name, setName] = useState(saved);
  const input = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const { mounted, motionProps } = useEnterExit(name !== saved, bar);

  const close = (value: string) => {
    // The buttons are leaving, so the focus goes back to the field first.
    input.current?.focus();
    setSaved(value);
    setName(value);
  };

  return (
    <div className="relative flex min-h-64 w-full max-w-sm flex-col overflow-hidden rounded-lg border border-border bg-card p-4 text-card-foreground">
      <Field>
        <FieldLabel>Name of the project</FieldLabel>
        <Input ref={input} value={name} onChange={(event) => setName(event.currentTarget.value)} />
      </Field>
      {mounted && (
        <div
          ref={bar}
          {...motionProps}
          className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-popover p-2 ps-3 text-popover-foreground text-sm shadow-lg transition duration-300 ease-out data-ending-style:translate-y-4 data-starting-style:translate-y-4 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
        >
          <p className="me-auto">Not saved yet</p>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => close(saved)}>
              Undo
            </Button>
            <Button size="sm" onClick={() => close(name)}>
              Save
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
