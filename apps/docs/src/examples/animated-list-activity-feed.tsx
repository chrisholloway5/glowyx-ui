"use client";

import { AnimatedList, Button, Card } from "glowyx-ui";
import { useState } from "react";

const events = [
  "Ana joined the team",
  "Version 2 is live",
  "Ben closed 14 issues",
  "Chloé approved the budget",
  "The nightly backup finished",
];

export default function AnimatedListActivityFeed() {
  // The newest first. Each number is an event's own, so it makes a good key.
  const [shown, setShown] = useState([2, 1, 0]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Button
        variant="outline"
        size="sm"
        className="self-center"
        onClick={() =>
          setShown(([newest = 0, ...rest]) => [newest + 1, newest, ...rest].slice(0, 6))
        }
      >
        Add an event
      </Button>
      <AnimatedList aria-live="polite" className="flex flex-col gap-3">
        {shown.map((id) => (
          <Card key={id} render={<li />} className="px-4 py-3 text-sm">
            {events[id % events.length]}
          </Card>
        ))}
      </AnimatedList>
    </div>
  );
}
