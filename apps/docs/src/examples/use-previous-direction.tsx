"use client";

import { Button, usePrevious } from "glowyx-ui";
import { useState } from "react";

const steps = [
  "Whisk the eggs with the sugar until they are pale.",
  "Fold in the flour, a third at a time.",
  "Bake for 25 minutes, and don't open the oven.",
];

export default function UsePreviousDirection() {
  const [index, setIndex] = useState(0);
  const forward = index >= usePrevious(index, { initial: 0 });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 overflow-hidden rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div aria-live="polite" className="min-h-20">
        {/* A new key makes a new element, which comes in from the side people are going to. */}
        <div
          key={index}
          className={`transition duration-300 starting:opacity-0 motion-reduce:transition-none ${
            forward
              ? "starting:translate-x-8 starting:translate-y-0 rtl:starting:-translate-x-8"
              : "starting:-translate-x-8 starting:translate-y-0 rtl:starting:translate-x-8"
          }`}
        >
          <p className="text-muted-foreground text-sm">
            Step {index + 1} of {steps.length}
          </p>
          <p className="mt-1">{steps[index]}</p>
        </div>
      </div>
      <div className="flex justify-between gap-2">
        {/* focusableWhenDisabled: at either end the button would else drop the focus. */}
        <Button
          variant="outline"
          disabled={index === 0}
          focusableWhenDisabled
          onClick={() => setIndex(index - 1)}
        >
          Back
        </Button>
        <Button
          disabled={index === steps.length - 1}
          focusableWhenDisabled
          onClick={() => setIndex(index + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
