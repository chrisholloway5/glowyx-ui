"use client";

import {
  AllDoneIllustration,
  Checkbox,
  CheckboxGroup,
  EmptyState,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  Label,
} from "glowyx-ui";
import { useState } from "react";

const tasks = ["Reply to the landlord", "Book the train to Bergen", "Send the photos to Ada"];

export default function SuccessIllustrationsInboxZero() {
  const [done, setDone] = useState(tasks);
  const left = tasks.length - done.length;

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <CheckboxGroup
        aria-label="Today's tasks"
        value={done}
        onValueChange={setDone}
        className="flex flex-col gap-3"
      >
        {tasks.map((task) => (
          <Label key={task}>
            <Checkbox value={task} /> {task}
          </Label>
        ))}
      </CheckboxGroup>
      {/* The room stays, so that nothing jumps when a task is opened again. */}
      <EmptyState live size="sm" className="min-h-64">
        {left === 0 && (
          <EmptyStateMedia variant="bare">
            <AllDoneIllustration />
          </EmptyStateMedia>
        )}
        <EmptyStateTitle>{left === 0 ? "All done for today" : `${left} to go`}</EmptyStateTitle>
        <EmptyStateDescription>
          {left === 0 ? "The next one is due on Monday." : "Tick the last one, and you are free."}
        </EmptyStateDescription>
      </EmptyState>
    </div>
  );
}
