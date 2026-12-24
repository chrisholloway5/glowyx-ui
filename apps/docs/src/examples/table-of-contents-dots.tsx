"use client";

import { TableOfContents } from "glowyx-ui";
import { useRef } from "react";

const stops = [
  {
    id: "walk-bridge",
    title: "The iron bridge",
    level: 2,
    text: "Begin on the north side, where the steps are. The bridge was built in two years and painted for forty.",
  },
  {
    id: "walk-mill",
    title: "The mill",
    level: 2,
    text: "It ground flour until 1961. Today there is a bakery in it, which seems only fair.",
  },
  {
    id: "walk-wheel",
    title: "The wheel",
    level: 3,
    text: "It still turns on Sundays. Stand on the left, or you will get wet.",
  },
  {
    id: "walk-meadow",
    title: "The meadow",
    level: 2,
    text: "Keep to the path in May and June, while the lapwings are nesting. There is a bench halfway.",
  },
  { id: "walk-station", title: "The station", level: 2, text: "Trains go back every half hour." },
];
const items = stops.map(({ id, title, level }) => ({ id, label: title, level }));

export default function TableOfContentsDots() {
  const text = useRef<HTMLElement>(null);
  return (
    <div className="flex w-full max-w-lg items-center gap-3">
      <article
        ref={text}
        aria-label="A walk along the river"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
        tabIndex={0}
        className="relative h-72 min-w-0 flex-1 scroll-pt-4 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <div className="flex flex-col gap-8">
          {stops.map(({ id, title, text }) => (
            <section key={id} className="flex flex-col gap-2">
              <h3 id={id} className="font-semibold text-lg">
                {title}
              </h3>
              <p className="text-muted-foreground leading-7">{text}</p>
            </section>
          ))}
        </div>
      </article>
      <TableOfContents
        items={items}
        target={text}
        variant="dots"
        wideFrom="always"
        className="w-12 shrink-0 self-center"
      />
    </div>
  );
}
