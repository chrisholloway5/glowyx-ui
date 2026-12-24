"use client";

import {
  Button,
  SetupChecklist,
  SetupChecklistDone,
  SetupChecklistHeader,
  SetupChecklistItem,
} from "glowyx-ui";
import { useState } from "react";

export default function SetupChecklistAllDone() {
  // Store it with the account, so that the list is gone on the next visit.
  const [open, setOpen] = useState(true);

  return (
    <SetupChecklist
      className="w-full max-w-lg"
      value={["project", "people", "tasks"]}
      closable
      open={open}
      onOpenChange={setOpen}
      restoreHint="The first steps are now under Help."
    >
      <SetupChecklistHeader>First steps</SetupChecklistHeader>
      <SetupChecklistItem id="project" title="Create a project" />
      <SetupChecklistItem id="people" title="Bring your people in" />
      <SetupChecklistItem id="tasks" title="Hand out the first tasks" />
      <SetupChecklistDone>
        <p>That's all it takes. Your project is ready to begin.</p>
        <Button size="sm" onClick={() => setOpen(false)}>
          Go to the project
        </Button>
      </SetupChecklistDone>
    </SetupChecklist>
  );
}
