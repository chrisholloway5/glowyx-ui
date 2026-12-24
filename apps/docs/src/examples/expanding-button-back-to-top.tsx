"use client";

import { ExpandingButton, useScrollState } from "glowyx-ui";
import { ArrowUp } from "lucide-react";
import { useRef } from "react";

const steps = [
  "Soak the beans in cold water the evening before.",
  "Fry the onions slowly, until they are soft and golden.",
  "Add the garlic, the thyme and a spoon of tomato paste.",
  "Pour in the beans and enough stock to cover them.",
  "Let it simmer for an hour and a half, with the lid half on.",
  "Taste it, and only now add the salt.",
  "Stir in the greens and give them five minutes.",
  "Serve it with bread and a little oil.",
];

export default function ExpandingButtonBackToTop() {
  const list = useRef<HTMLDivElement>(null);
  const { atStart, direction } = useScrollState({ target: list });
  return (
    <div className="relative w-full max-w-sm">
      <section
        ref={list}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls has to be reached by the keyboard
        tabIndex={0}
        aria-label="Bean stew"
        className="h-64 overflow-y-auto rounded-xl border border-border bg-card p-4 pb-16 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <ol className="space-y-5 text-sm">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <div className="absolute end-4 bottom-4">
        <ExpandingButton
          icon={<ArrowUp />}
          label="Back to the top"
          side="start"
          variant="outline"
          disabled={atStart}
          expanded={direction === "back" && !atStart}
          onClick={() => {
            list.current?.scrollTo({ top: 0 });
            list.current?.focus();
          }}
        />
      </div>
    </div>
  );
}
