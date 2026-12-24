"use client";

import { BackToTop } from "glowyx-ui";
import { useRef } from "react";

const steps = [
  "Soak the beans the evening before, in twice as much water as you think they need.",
  "In the morning, pour the water off and put the beans in a heavy pot with fresh water, a bay leaf and half an onion.",
  "Let them come to the boil slowly. Take off the foam, then turn the heat down until only a bubble rises here and there.",
  "Don't salt them yet. Salt makes the skins tough, and a tough bean stays tough.",
  "After an hour, taste one. If it is soft at the edge and firm in the middle, it needs another half hour.",
  "Meanwhile, cut a carrot, a stick of celery and the other half of the onion as small as you can.",
  "Fry them in plenty of oil until they smell sweet. That takes longer than any recipe admits.",
  "Add two crushed cloves of garlic, and a minute later a spoon of tomato paste. Let it darken.",
  "Now the beans, with enough of their water to cover them. Salt, at last, and pepper.",
  "Mash a ladle of them against the side of the pot. That is what makes the soup thick.",
  "Leave it alone for twenty minutes. Lay the table, or do nothing at all.",
  "Serve it with old bread at the bottom of the bowl and new oil on top.",
];

export default function BackToTopBasic() {
  const area = useRef<HTMLElement>(null);
  return (
    // Stands for the page. In an app, put BackToTop last in main and leave out target.
    <section
      ref={area}
      aria-label="Bean soup"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-xl border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ol className="flex flex-col gap-6 p-6 leading-7">
        {steps.map((step, i) => (
          <li key={step}>
            <span className="block font-medium text-muted-foreground text-sm">Step {i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <BackToTop target={area} />
    </section>
  );
}
