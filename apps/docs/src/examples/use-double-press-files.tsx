"use client";

import { Button, useDoublePress } from "glowyx-ui";
import { useId, useState } from "react";

const files = ["Budget.xlsx", "Floor plan.pdf", "Meeting notes.txt"];

function File({
  name,
  chosen,
  onChoose,
  onOpen,
}: {
  name: string;
  chosen: boolean;
  onChoose: () => void;
  onOpen: () => void;
}) {
  const hint = useId();
  const press = useDoublePress({ onPress: onChoose, onDouble: onOpen });

  return (
    <li>
      <button
        type="button"
        {...press}
        aria-pressed={chosen}
        aria-describedby={hint}
        className="min-h-11 w-full break-words rounded-md border border-border px-3 text-start aria-pressed:border-primary aria-pressed:font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <bdi>{name}</bdi>
      </button>
      <span id={hint} className="sr-only">
        Shift and Enter open it.
      </span>
    </li>
  );
}

export default function UseDoublePressFiles() {
  const [chosen, setChosen] = useState<string>();
  const [open, setOpen] = useState<string>();

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <ul className="flex flex-col gap-2" aria-label="Files">
        {files.map((name) => (
          <File
            key={name}
            name={name}
            chosen={chosen === name}
            onChoose={() => setChosen(name)}
            onOpen={() => setOpen(name)}
          />
        ))}
      </ul>
      <Button className="self-start" disabled={!chosen} onClick={() => setOpen(chosen)}>
        Open
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {open ? `${open} is open.` : "Nothing is open."}
      </p>
    </div>
  );
}
