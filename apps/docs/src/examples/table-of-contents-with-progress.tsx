"use client";

import { TableOfContents, TableOfContentsList, TableOfContentsProgress } from "glowyx-ui";
import { useRef } from "react";

const parts = [
  {
    id: "story-door",
    title: "The door",
    text: "The house had eleven doors and we had keys for ten. Nobody minded until the autumn, when the smell of apples began to come from behind the last one.",
  },
  {
    id: "story-locksmith",
    title: "The locksmith",
    text: "She came on a bicycle, with one bag. She looked at the lock for a long time and at us for a short one. Then she asked who had last been in there, and we had to say that we had no idea.",
  },
  {
    id: "story-orchard",
    title: "The orchard",
    text: "Behind the door was no room at all, but a flight of steps, and at the end of it a garden with a wall around it. The trees hadn't been cut for thirty years. They were full.",
  },
  {
    id: "story-keys",
    title: "Eleven keys",
    text: "We had two made, and hung one of them on a nail beside the door.",
  },
];
const items = parts.map(({ id, title }) => ({ id, label: title }));

export default function TableOfContentsWithProgress() {
  const text = useRef<HTMLElement>(null);
  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-6 md:flex-row">
      <TableOfContents
        items={items}
        target={text}
        label="In this story"
        variant="plain"
        phone="hidden"
        wideFrom="md"
        className="md:w-44 md:shrink-0"
      >
        <TableOfContentsProgress />
        <TableOfContentsList />
      </TableOfContents>
      <article
        ref={text}
        aria-label="The eleventh door"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
        tabIndex={0}
        className="relative h-72 w-full min-w-0 flex-1 scroll-pt-5 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <div className="flex flex-col gap-6">
          {parts.map(({ id, title, text }) => (
            <section key={id} className="flex flex-col gap-2">
              <h3 id={id} className="font-semibold text-lg">
                {title}
              </h3>
              <p className="text-muted-foreground leading-7">{text}</p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
