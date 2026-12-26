"use client";

import { Button, Field, FieldLabel, Input, Tour, type TourStep } from "glowyx-ui";
import { useState } from "react";

const steps: TourStep[] = [
  {
    id: "new",
    target: "#tour-new-list",
    title: "Begin with a list",
    content: "Press the button that is lit, and it opens a new one.",
    advanceOn: "click",
  },
  {
    id: "name",
    target: "#tour-list-name",
    title: "Give it a name",
    content: "Such as Saturday market. Press Enter when you are done.",
    advanceOn: "change",
  },
  {
    id: "done",
    title: "That was all",
    content: "Your list is saved. Open it on your phone and it is there, too.",
  },
];

export default function TourInteractive() {
  const [open, setOpen] = useState(false);
  const [isNew, setIsNew] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex min-h-36 flex-col gap-4 rounded-xl border border-border p-4">
        <Button id="tour-new-list" className="self-start" onClick={() => setIsNew(true)}>
          New list
        </Button>
        {isNew && (
          <Field name="list">
            <FieldLabel>Name of the list</FieldLabel>
            <Input id="tour-list-name" autoComplete="off" />
          </Field>
        )}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => {
          setIsNew(false);
          setOpen(true);
        }}
      >
        Show me how
      </Button>
      <Tour steps={steps} open={open} onOpenChange={setOpen} />
    </div>
  );
}
