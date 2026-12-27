"use client";

import { SwipeAction, SwipeActions, SwipeActionsGroup } from "glowyx-ui";
import { CheckIcon, ClockIcon, PencilIcon } from "lucide-react";
import { useState } from "react";

const jobs = ["Oil the hinges", "Call the ferry office", "Order two life jackets"];

/** Opening one row closes the other, and the settings stand in one place for all of them. */
export default function SwipeActionsList() {
  const [states, setStates] = useState<Record<string, string>>({});
  const set = (job: string, state: string) => setStates((states) => ({ ...states, [job]: state }));
  return (
    <SwipeActionsGroup menu="button">
      <ul className="grid w-full max-w-md gap-2">
        {jobs.map((job) => (
          <SwipeActions
            key={job}
            render={<li />}
            label={job}
            start={
              <SwipeAction
                full
                tone="success"
                icon={<CheckIcon />}
                label="Done"
                onAction={() => set(job, "Done")}
              />
            }
            end={
              <>
                <SwipeAction
                  icon={<PencilIcon />}
                  label="Edit"
                  onAction={() => set(job, "Being edited")}
                />
                <SwipeAction
                  tone="warning"
                  icon={<ClockIcon />}
                  label="Later"
                  onAction={() => set(job, "Later")}
                />
              </>
            }
            className="rounded-lg bg-muted"
          >
            <p className="flex justify-between gap-3 p-4">
              {job}
              <span className="text-muted-foreground text-sm">{states[job]}</span>
            </p>
          </SwipeActions>
        ))}
      </ul>
    </SwipeActionsGroup>
  );
}
