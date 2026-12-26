"use client";

import { Button, fireConfetti } from "glowyx-ui";
import { useState } from "react";

const steps = [
  { title: "Add your first project", text: "Everything you make lives in a project." },
  { title: "Invite your team", text: "They see what you see, from the first day on." },
  { title: "You know your way around", text: "That was all. Your first project is waiting." },
];

export default function ConfettiEndOfTour() {
  const [step, setStep] = useState(0);
  const isLast = step === steps.length - 1;

  function next() {
    const to = isLast ? 0 : step + 1;
    setStep(to);
    if (to === steps.length - 1) void fireConfetti({ preset: "sides" });
  }

  return (
    <section
      aria-label="Tour"
      className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground"
    >
      <div aria-live="polite" className="flex flex-col gap-1">
        <p className="text-muted-foreground text-sm">{`Step ${step + 1} of ${steps.length}`}</p>
        <p className="font-medium">{steps[step]?.title}</p>
        <p className="text-muted-foreground text-sm">{steps[step]?.text}</p>
      </div>
      <Button className="self-end" onClick={next}>
        {isLast ? "Start again" : "Next"}
      </Button>
    </section>
  );
}
