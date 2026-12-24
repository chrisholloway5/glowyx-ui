"use client";

import { SaveBar, Toggle, ToggleGroup } from "glowyx-ui";
import { useState } from "react";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function SaveBarByHand() {
  const [saved, setSaved] = useState(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [open, setOpen] = useState(saved);
  const changed = days.filter((day) => saved.includes(day) !== open.includes(day));

  async function save() {
    // Stands in for your request.
    await new Promise((done) => setTimeout(done, 900));
    setSaved(open);
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <ToggleGroup multiple value={open} onValueChange={setOpen} aria-label="Open on">
        {days.map((day) => (
          <Toggle key={day} value={day}>
            {day}
          </Toggle>
        ))}
      </ToggleGroup>
      <SaveBar
        strategy="static"
        guard={false}
        dirty={changed.length}
        onSave={save}
        onDiscard={() => setOpen(saved)}
        labels={{ changes: (count) => (count ? `Changed: ${changed.join(", ")}` : "Unsaved days") }}
      />
    </div>
  );
}
