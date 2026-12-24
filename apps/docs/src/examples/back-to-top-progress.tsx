"use client";

import { BackToTop } from "glowyx-ui";
import { useRef } from "react";

const months = [
  ["January", "Prune the apple trees while they sleep. Order seeds before everybody else does."],
  ["February", "Sow peppers on the window sill. They are slow, and they know it."],
  ["March", "Turn the compost. Cut the raspberries down to a hand above the ground."],
  ["April", "Peas can go out. Keep a fleece ready for the nights that still bite."],
  ["May", "Everything at once. Plant tomatoes after the middle of the month, never before."],
  ["June", "Water in the morning, deep and seldom. Pick strawberries before the birds are up."],
  ["July", "Take out the side shoots of the tomatoes. Sow the leeks for winter."],
  ["August", "Harvest, and give half of the courgettes away. Then the other half."],
  ["September", "Save seeds from the best plant, not from the last one."],
  ["October", "Dig in what is left. Plant garlic, a hand apart."],
  ["November", "Cover the beds with leaves. Clean the tools and oil them."],
  ["December", "Do nothing. The garden doesn't either."],
] as const;

export default function BackToTopProgress() {
  const area = useRef<HTMLElement>(null);
  return (
    <section
      ref={area}
      aria-label="The garden year"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-xl border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <dl className="flex flex-col gap-6 p-6 leading-7">
        {months.map(([month, work]) => (
          <div key={month}>
            <dt className="font-semibold">{month}</dt>
            <dd className="text-muted-foreground">{work}</dd>
          </div>
        ))}
      </dl>
      <BackToTop target={area} variant="progress" showOn="always" showAfter={0.5} />
    </section>
  );
}
