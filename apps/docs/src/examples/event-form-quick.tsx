"use client";

import {
  Button,
  EventForm,
  type EventFormActions,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "glowyx-ui";
import { useRef, useState } from "react";

export default function EventFormQuick() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const form = useRef<EventFormActions>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : form.current?.leave())}>
        <PopoverTrigger render={<Button variant="outline" />}>New event</PopoverTrigger>
        <PopoverContent aria-label="New event" className="w-90 max-w-(--available-width)">
          <EventForm
            density="quick"
            locale="en-GB"
            event={{ start: "2026-12-24T14:00" }}
            actionsRef={form}
            onCancel={() => setOpen(false)}
            onSubmit={(event) => {
              setTitle(event.title);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {title && <p className="text-muted-foreground text-sm">Saved: {title}</p>}
    </div>
  );
}
