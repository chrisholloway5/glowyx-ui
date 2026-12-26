"use client";

import { Button, Message, MessageContent, ThinkingIndicator, useInterval } from "glowyx-ui";
import { BookOpenIcon, PenLineIcon, ScaleIcon, SearchIcon } from "lucide-react";
import { useState } from "react";

// What your server reports as it works.
const steps = [
  { label: "Searching the handbook", detail: "storm, roof, insurance", icon: <SearchIcon /> },
  { label: "Reading 3 pages", detail: "guide/storm-damage.md", icon: <BookOpenIcon /> },
  { label: "Comparing them with your contract", detail: "contract-2024.pdf", icon: <ScaleIcon /> },
  { label: "Writing the answer", detail: "2 of 3 sections", icon: <PenLineIcon /> },
];

export default function ThinkingIndicatorSteps() {
  const [step, setStep] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  useInterval(() => setStep(step + 1), isRunning && step < steps.length ? 2000 : null);

  return (
    <div className="flex min-h-36 w-full max-w-md flex-col items-start gap-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setStep(0);
          setIsRunning(true);
        }}
      >
        Play it
      </Button>
      <Message from="assistant" className="w-full">
        {step < steps.length ? (
          <ThinkingIndicator {...steps[step]} />
        ) : (
          <MessageContent>
            Yes, the roof is covered. Send them the photos within seven days.
          </MessageContent>
        )}
      </Message>
    </div>
  );
}
