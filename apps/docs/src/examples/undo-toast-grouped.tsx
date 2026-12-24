"use client";

import { Button, useUndoable } from "glowyx-ui";
import { useState } from "react";

const messages = [
  { id: 1, title: "Minutes of Monday's meeting" },
  { id: 2, title: "Your train ticket to Leeds" },
  { id: 3, title: "Photos from the garden" },
  { id: 4, title: "Invoice for November" },
];

export default function UndoToastGrouped() {
  const [archived, setArchived] = useState<readonly number[]>([]);
  const { run } = useUndoable<number>({
    apply: (id) => setArchived((all) => [...all, id]),
    revert: (id) => setArchived((all) => all.filter((other) => other !== id)),
    // In your app: fetch(`/api/messages/${id}/archive`, { method: "POST", keepalive })
    commit: () => new Promise((done) => setTimeout(done, 400)),
    group: "archive",
  });
  const inbox = messages.filter(({ id }) => !archived.includes(id));

  return (
    <ul className="m-0 flex min-h-56 w-full max-w-md list-none flex-col p-0">
      {inbox.map(({ id, title }) => (
        <li
          key={id}
          className="flex items-center justify-between gap-3 border-border border-b py-2"
        >
          <span className="min-w-0 text-sm">{title}</span>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Archive ${title}`}
            onClick={() =>
              run(id, (count) => (count === 1 ? "Message archived" : `${count} messages archived`))
            }
          >
            Archive
          </Button>
        </li>
      ))}
      {inbox.length === 0 && (
        <li className="py-2 text-muted-foreground text-sm">Nothing left to read.</li>
      )}
    </ul>
  );
}
