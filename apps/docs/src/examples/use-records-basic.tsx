"use client";

import { Button, Checkbox, Label, Spinner, Switch, useRecords } from "glowyx-ui";
import { useRef, useState } from "react";

interface Task {
  id: string;
  title: string;
  done: boolean;
}

const tasks: Task[] = [
  { id: "1", title: "Order the worktop", done: true },
  { id: "2", title: "Book the electrician", done: false },
  { id: "3", title: "Choose the tiles", done: false },
];
const words = { add: "Added", update: "Changed", remove: "Removed" };

export default function UseRecordsBasic() {
  const [failing, setFailing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const { rows, update, remove, undo, isPending, errorOf, retry, dismiss, lastChange } = useRecords(
    {
      rows: tasks,
      getId: (task) => task.id,
      // Stands in for your server. In an app, this is a fetch.
      onSave: async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
        if (failing) throw new Error("The server can't be reached.");
      },
    },
  );
  const canUndo = lastChange?.status === "saved" && lastChange.undoes === undefined;

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <h3 ref={heading} tabIndex={-1} className="font-medium">
        Kitchen
      </h3>
      <ul className="grid gap-2 text-sm">
        {rows.map((task) => (
          <li key={task.id} className="grid gap-2 rounded-lg border border-border px-3 py-2">
            <div className="flex min-h-8 items-center gap-3">
              <Label className="min-w-0 flex-1">
                <Checkbox
                  checked={task.done}
                  onCheckedChange={(done) => update(task.id, { done })}
                />
                {task.title}
              </Label>
              {isPending(task.id) && <Spinner label={`Saving ${task.title}`} />}
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove ${task.title}`}
                onClick={() => {
                  remove(task.id);
                  heading.current?.focus();
                }}
              >
                Remove
              </Button>
            </div>
            {errorOf(task.id) !== undefined && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className="text-destructive">
                  Not saved. {(errorOf(task.id) as Error).message}
                </p>
                <Button size="sm" variant="outline" onClick={() => retry(task.id)}>
                  Try again
                </Button>
                <Button size="sm" variant="ghost" onClick={() => dismiss(task.id)}>
                  Leave it
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="flex min-h-8 items-center gap-3 text-sm">
        <p role="status">{canUndo && `${words[lastChange.kind]}.`}</p>
        {canUndo && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              undo(lastChange.id);
              heading.current?.focus();
            }}
          >
            Undo
          </Button>
        )}
      </div>
      <Label>
        <Switch checked={failing} onCheckedChange={setFailing} /> Let saving fail
      </Label>
    </div>
  );
}
