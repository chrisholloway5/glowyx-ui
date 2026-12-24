"use client";

import { TableOfContents } from "glowyx-ui";
import { useRef } from "react";

const rules = [
  {
    id: "garden-plots",
    title: "Your plot",
    text: "A plot is yours for a year, from March to February. Keep the path beside it clear, half of it on each side. If you can't come for a month, tell us, and somebody will water for you.",
  },
  {
    id: "garden-water",
    title: "Water",
    text: "Fill your can at the barrels first and at the tap last. The tap is off from November to March, so that the pipes don't freeze.",
  },
  {
    id: "garden-tools",
    title: "Shared tools",
    text: "Everything in the shed is for everybody. Bring it back clean on the same day, and write in the book by the door if something broke. Nobody will ask who it was.",
  },
  {
    id: "garden-compost",
    title: "Compost",
    text: "Leaves, peel and coffee go in the left bin. The right one rests until spring. No cooked food, please: the rats like it as much as we do.",
  },
  { id: "garden-visitors", title: "Visitors", text: "Always, until it gets dark." },
];
const items = rules.map(({ id, title }) => ({ id, label: title }));

export default function TableOfContentsBar() {
  const box = useRef<HTMLElement>(null);
  return (
    <section
      ref={box}
      aria-label="Rules of the garden"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
      tabIndex={0}
      className="relative h-96 w-full max-w-sm overflow-y-auto rounded-xl border border-border bg-background focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <TableOfContents items={items} wideFrom="never" target={box} label="Rules" />
      <div className="flex flex-col gap-6 p-4">
        {rules.map(({ id, title, text }) => (
          <section key={id} className="flex flex-col gap-2">
            <h3 id={id} className="font-semibold text-lg">
              {title}
            </h3>
            <p className="text-muted-foreground leading-7">{text}</p>
          </section>
        ))}
      </div>
    </section>
  );
}
