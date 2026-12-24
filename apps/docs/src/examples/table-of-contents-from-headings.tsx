"use client";

import { TableOfContents } from "glowyx-ui";
import { useRef } from "react";

// What a CMS or a Markdown file gives you: headings without ids, and two of them alike.
const html = `
  <h2>Before you leave</h2>
  <p>Book the night train early: the beds go first. A passport is only checked on the ferry, but take it along.</p>
  <h3>What to pack</h3>
  <p>Layers, a cup, and something to read in a tunnel. The dining car takes cards, the kiosk at the border doesn't.</p>
  <h2>The way north</h2>
  <p>Sit on the left for the lakes. After midnight the train is split, so mind that you are in the right half.</p>
  <h3>Where to sleep</h3>
  <p>The hostel by the harbour has rooms of two and four, and a sauna that is lit on Fridays.</p>
  <h2>The way back</h2>
  <p>Take the coast road. It is three hours longer, and nobody has ever been sorry.</p>
  <h3>Where to sleep</h3>
  <p>In the lighthouse, if it is free.</p>
`;

export default function TableOfContentsFromHeadings() {
  const text = useRef<HTMLElement>(null);
  return (
    <div className="flex w-full max-w-2xl items-start gap-6">
      <TableOfContents
        from={text}
        target={text}
        phone="hidden"
        wideFrom="md"
        size="sm"
        className="w-44 shrink-0"
      />
      <article
        ref={text}
        aria-label="By train to the north"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
        tabIndex={0}
        className="relative h-80 min-w-0 flex-1 scroll-pt-5 overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring [&_h2]:font-semibold [&_h2]:text-xl [&_h3]:font-semibold [&_p]:mt-2 [&_p]:mb-6 [&_p]:text-muted-foreground [&_p]:leading-7"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: our own text. Clean what others wrote first.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
