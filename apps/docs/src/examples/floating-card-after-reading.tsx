"use client";

import {
  buttonVariants,
  FloatingCard,
  FloatingCardActions,
  FloatingCardClose,
  FloatingCardDescription,
  FloatingCardTitle,
} from "glowyx-ui";
import { useRef } from "react";

const steps = [
  "Weigh the flour and the water, stir them together and let the bowl rest for half an hour.",
  "Add the salt and the starter. Fold the dough over itself every half hour, four times in all.",
  "Leave it on the kitchen table until it has grown by half. In a warm room that takes four hours.",
  "Shape a loaf, put it into a floured basket and leave it in the fridge overnight.",
  "Heat the oven with a heavy pot in it, as hot as it goes, for three quarters of an hour.",
  "Bake with the lid on for 25 minutes and without it for 20. Let it cool before you cut it.",
];

export default function FloatingCardAfterReading() {
  const halfway = useRef<HTMLLIElement>(null);

  return (
    <div className="relative w-full max-w-2xl overflow-hidden rounded-lg border border-border">
      <section
        aria-label="Recipe"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
        tabIndex={0}
        className="h-72 overflow-y-auto p-6 focus-visible:outline-hidden focus-visible:inset-ring-[3px] focus-visible:inset-ring-ring forced-colors:focus-visible:-outline-offset-2"
      >
        <h3 className="font-semibold text-xl">A loaf for the weekend</h3>
        <ol className="mt-4 flex list-decimal flex-col gap-8 ps-5 pb-40 leading-7">
          {steps.map((step, i) => (
            <li key={step} ref={i === 4 ? halfway : undefined}>
              {step}
            </li>
          ))}
        </ol>
      </section>
      <FloatingCard strategy="absolute" size="sm" showAfter={{ element: halfway }}>
        <FloatingCardTitle>One recipe each Friday?</FloatingCardTitle>
        <FloatingCardDescription>We send it by email, and nothing else.</FloatingCardDescription>
        <FloatingCardActions>
          <a href="#newsletter" className={buttonVariants({ size: "sm" })}>
            Get the recipes
          </a>
        </FloatingCardActions>
        <FloatingCardClose />
      </FloatingCard>
    </div>
  );
}
