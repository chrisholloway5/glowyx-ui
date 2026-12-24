"use client";

import { Button, useAutoAdvance } from "glowyx-ui";
import { useRef, useState } from "react";

const steps = [
  { title: "Measure the room", text: "Length and width are enough. Leave out the bay window." },
  { title: "Choose the boards", text: "Order one pack more than you need, for the offcuts." },
  { title: "Let them rest", text: "Two days in the room, still packed, before you lay the first." },
];

export default function UseAutoAdvanceSteps() {
  const region = useRef<HTMLElement>(null);
  const [value, setValue] = useState(0);
  const { playing, canPlay, toggle, stop } = useAutoAdvance({
    ref: region,
    count: steps.length,
    value,
    onValueChange: setValue,
    interval: 5000,
  });

  return (
    <section
      ref={region}
      aria-label="Laying a floor"
      className="flex w-full max-w-sm flex-col gap-3"
    >
      <div className="flex min-h-8 items-center justify-between gap-3">
        <p className="font-medium">Laying a floor</p>
        {canPlay && (
          <Button size="sm" variant="outline" onClick={toggle}>
            {playing ? "Stop changing" : "Start changing"}
          </Button>
        )}
      </div>
      <ol className="flex flex-col gap-1">
        {steps.map((step, index) => (
          <li key={step.title}>
            <button
              type="button"
              aria-current={index === value ? "step" : undefined}
              onClick={() => {
                stop();
                setValue(index);
              }}
              className="group flex w-full cursor-pointer gap-3 rounded-lg border border-transparent p-3 text-start text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring aria-[current=step]:border-border aria-[current=step]:bg-muted"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background font-medium text-xs group-aria-[current=step]:border-primary group-aria-[current=step]:bg-primary group-aria-[current=step]:text-primary-foreground forced-colors:group-aria-[current=step]:bg-[Highlight] forced-colors:group-aria-[current=step]:text-[HighlightText] forced-colors:group-aria-[current=step]:forced-color-adjust-none">
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-medium leading-6">{step.title}</span>
                <span className="block text-muted-foreground">{step.text}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
