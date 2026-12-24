"use client";

import { Button, Input, SaveStatus, Textarea, useAutosave } from "glowyx-ui";
import { useState } from "react";

const opened = {
  title: "Minutes, 24 December",
  text: "The new ovens arrive in the second week of January. Until then we bake in two shifts.",
};

/** Stands for your server. This one is slow, so the sign says that it saves. */
async function saveNote(_note: typeof opened) {
  await new Promise((resolve) => setTimeout(resolve, 1200));
}

export default function SaveStatusPage() {
  const [note, setNote] = useState(opened);
  const [shared, setShared] = useState(false);
  const { status, savedAt, retry, flush } = useAutosave({
    value: note,
    save: saveNote,
    savedAt: "2026-12-24T09:15:00Z",
  });
  return (
    <div className="flex w-full max-w-lg flex-col rounded-lg border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-3">
        <SaveStatus variant="badge" size="sm" {...{ status, savedAt }} onRetry={retry} />
        <Button
          size="sm"
          // What was typed a moment ago has to be in what the others see.
          onClick={async () => setShared(await flush())}
        >
          {shared ? "Shared" : "Share"}
        </Button>
      </header>
      <div className="flex flex-col gap-1 p-2">
        <Input
          aria-label="Title"
          variant="plain"
          className="font-semibold"
          value={note.title}
          onValueChange={(title) => setNote({ ...note, title })}
        />
        <Textarea
          aria-label="Text"
          variant="plain"
          rows={4}
          value={note.text}
          onChange={(event) => setNote({ ...note, text: event.target.value })}
        />
      </div>
    </div>
  );
}
