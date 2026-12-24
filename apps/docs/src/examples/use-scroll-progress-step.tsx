"use client";

import { ScrollArea, useScrollProgress } from "glowyx-ui";
import { useRef, useState } from "react";

const steps = [
  {
    title: "Feed",
    text: "Stir a spoon of flour and a spoon of water into the starter in the evening. By morning it has doubled and smells of apples.",
  },
  {
    title: "Fold",
    text: "Mix the dough and let it rest. Then pull each side up and over the middle, four times in two hours. It grows smooth under your hands.",
  },
  {
    title: "Bake",
    text: "Heat the pot until it is very hot, drop the loaf in and put the lid on. After half an hour, take the lid off and wait for the crust to brown.",
  },
];

export default function UseScrollProgressStep() {
  const text = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  // The state is a whole number, so it renders twice on the way down and not at every pixel.
  // It starts a little after the text comes in, or the next step would light up before its text is in view.
  useScrollProgress(
    text,
    (progress) => setStep(Math.min(steps.length - 1, Math.floor(progress * steps.length))),
    { from: 0.1 },
  );

  return (
    <div className="w-full max-w-sm overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
      <ol className="flex border-border border-b">
        {steps.map(({ title }, i) => (
          <li
            key={title}
            aria-current={i === step ? "step" : undefined}
            className="flex-1 border-transparent border-b-2 px-2 py-2.5 text-center text-muted-foreground text-sm aria-[current]:border-primary aria-[current]:font-medium aria-[current]:text-foreground forced-colors:border-[Canvas] forced-colors:aria-[current]:border-[Highlight]"
          >
            {title}
          </li>
        ))}
      </ol>
      <ScrollArea aria-label="How to bake a loaf" className="h-56">
        <div ref={text} className="flex flex-col gap-24 px-5 py-16">
          {steps.map(({ title, text }) => (
            <section key={title} className="flex flex-col gap-1">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground text-sm leading-6">{text}</p>
            </section>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
