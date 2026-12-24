"use client";

import { useReducedMotion, useScrollProgress } from "glowyx-ui";
import { useRef } from "react";

const months = [
  { name: "May", crop: "Asparagus" },
  { name: "June", crop: "Strawberries" },
  { name: "July", crop: "Broad beans" },
  { name: "August", crop: "Tomatoes" },
  { name: "September", crop: "Plums" },
  { name: "October", crop: "Pumpkins" },
];

function Month({ name, crop }: { name: string; crop: string }) {
  const item = useRef<HTMLLIElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // 0.5 is the middle of the row: there a card is at its largest.
  useScrollProgress(
    item,
    (progress) => {
      const away = Math.abs(progress - 0.5) * 2;
      card.current?.style.setProperty("scale", String(1 - away * 0.2));
    },
    { axis: "x", disabled: reduced },
  );

  return (
    <li ref={item} className="shrink-0">
      <div
        ref={card}
        className="flex h-32 w-40 flex-col justify-end rounded-lg border border-border bg-card p-4 text-card-foreground motion-reduce:scale-100!"
      >
        <p className="text-muted-foreground text-sm">{name}</p>
        <p className="font-semibold">{crop}</p>
      </div>
    </li>
  );
}

export default function UseScrollProgressSideways() {
  return (
    <section
      aria-label="What is ripe when"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a row that scrolls has to be reached by keyboard
      tabIndex={0}
      className="w-full max-w-md overflow-x-auto rounded-lg py-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ul className="flex w-max gap-3 px-4">
        {months.map((month) => (
          <Month key={month.name} {...month} />
        ))}
      </ul>
    </section>
  );
}
