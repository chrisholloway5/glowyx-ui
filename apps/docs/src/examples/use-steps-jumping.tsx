"use client";

import { Button, useSteps } from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

const sections = {
  profile: "Your profile",
  photo: "A photo",
  prices: "Your prices",
  hours: "Opening hours",
};
const steps = Object.keys(sections) as (keyof typeof sections)[];

export default function UseStepsJumping() {
  const [completed, setCompleted] = useState(["photo"]);
  const { value, status, goTo } = useSteps({ steps, completed });
  const isDone = value !== undefined && completed.includes(value);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border p-4 text-sm">
      <ol className="flex flex-col gap-1">
        {steps.map((step) => (
          <li key={step}>
            <button
              type="button"
              aria-current={status(step) === "current" ? "step" : undefined}
              onClick={() => goTo(step)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-start hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring aria-[current=step]:bg-muted aria-[current=step]:font-medium"
            >
              <span className="min-w-0 flex-1">{sections[step]}</span>
              {completed.includes(step) && (
                <CheckIcon role="img" aria-label="Done" className="size-4 shrink-0" />
              )}
            </button>
          </li>
        ))}
      </ol>
      <Button
        size="sm"
        variant={isDone ? "outline" : "default"}
        className="self-start"
        onClick={() => {
          if (value === undefined) return;
          setCompleted(isDone ? completed.filter((step) => step !== value) : [...completed, value]);
        }}
      >
        {isDone ? "Mark as open" : "Mark as done"}
      </Button>
    </div>
  );
}
