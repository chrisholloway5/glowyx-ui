"use client";

import { Button, Kbd, useHotkey } from "glowyx-ui";
import { useState } from "react";

const folders = [
  { name: "Inbox", key: "I" },
  { name: "Drafts", key: "D" },
  { name: "Sent", key: "S" },
];

export default function UseHotkeySequence() {
  const [folder, setFolder] = useState("Inbox");
  useHotkey("g then i", () => setFolder("Inbox"));
  useHotkey("g then d", () => setFolder("Drafts"));
  useHotkey("g then s", () => setFolder("Sent"));

  return (
    <ul aria-label="Folders" className="flex w-full max-w-xs flex-col gap-1">
      {folders.map(({ name, key }) => (
        <li key={name}>
          <Button
            variant={name === folder ? "secondary" : "ghost"}
            aria-current={name === folder ? "true" : undefined}
            className="w-full justify-between"
            onClick={() => setFolder(name)}
          >
            {name}
            <span
              aria-hidden="true"
              className="flex items-center gap-1 text-muted-foreground text-xs"
            >
              <Kbd>G</Kbd> then <Kbd>{key}</Kbd>
            </span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
