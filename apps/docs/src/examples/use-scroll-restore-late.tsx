"use client";

import { Button, Skeleton, useScrollRestore } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const notes = [
  "Water the seedlings before nine",
  "Order more twine and labels",
  "Move the tomatoes under glass",
  "Sharpen both pairs of shears",
  "Turn the compost",
  "Sow the second row of beans",
  "Mend the gate by the pond",
  "Check the frost cover",
  "Cut back the mint",
  "Clean the bird bath",
  "Swap seeds with the neighbours",
  "Write down what came up",
];

export default function UseScrollRestoreLate() {
  const list = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(true);
  useScrollRestore(list, { id: "garden-notes", ready });

  // Stands for a request.
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(timer);
  }, [ready]);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <section
        ref={list}
        aria-label="Garden notes"
        aria-busy={!ready}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
        tabIndex={0}
        className="h-64 w-full overflow-y-auto rounded-lg border border-border bg-card p-4 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {ready ? (
          <ul className="divide-y divide-border text-sm">
            {notes.map((note) => (
              <li key={note} className="py-3">
                {note}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-4 py-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
      </section>
      <Button size="sm" variant="outline" loading={!ready} onClick={() => setReady(false)}>
        Load again
      </Button>
    </div>
  );
}
