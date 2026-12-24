"use client";

import { Button, PageDots } from "glowyx-ui";
import { BellRing, type LucideIcon, NotebookPen, Users } from "lucide-react";
import { useState } from "react";

const steps: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: NotebookPen,
    title: "Write it down once",
    text: "A shopping list, a recipe or a note for the plumber: all in one place.",
  },
  {
    icon: Users,
    title: "Share it at home",
    text: "Everybody in the household sees the same list, and what is ticked off.",
  },
  {
    icon: BellRing,
    title: "Be told in time",
    text: "You choose what may ring. Everything else waits until you look.",
  },
];

export default function PageDotsOnboarding() {
  const [at, setAt] = useState(0);
  const step = steps[at] ?? steps[0];
  if (!step) return null;
  const isLast = at === steps.length - 1;
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-6 rounded-2xl border border-border bg-card p-6 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
        <step.icon aria-hidden="true" className="size-9" />
      </span>
      <div aria-live="polite" className="min-h-28">
        <h3 className="font-semibold text-xl">{step.title}</h3>
        <p className="mt-2 text-muted-foreground text-sm">{step.text}</p>
      </div>
      {/* Without onValueChange nobody can press them: they only say how far one is. */}
      <PageDots variant="pill" count={steps.length} value={at} />
      <Button className="w-full" onClick={() => setAt(isLast ? 0 : at + 1)}>
        {isLast ? "Start again" : "Next"}
      </Button>
    </div>
  );
}
