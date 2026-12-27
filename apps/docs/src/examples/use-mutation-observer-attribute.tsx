"use client";

import { Button, useMutationObserver } from "glowyx-ui";
import { useRef, useState } from "react";

const start = 120;

export default function UseMutationObserverAttribute() {
  const box = useRef<HTMLTextAreaElement>(null);
  const [height, setHeight] = useState(start);

  // The browser writes the new size into the style attribute, without an event.
  useMutationObserver(box, () => setHeight(box.current?.offsetHeight ?? start), {
    attributeFilter: ["style"],
  });

  const resize = (to: number) => {
    if (box.current) box.current.style.height = `${to}px`;
  };

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <textarea
        ref={box}
        aria-label="Message"
        defaultValue="Pull the corner of this box, or use the buttons."
        className="w-full resize-y rounded-lg border border-border bg-card p-3 text-sm"
        style={{ height: start }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="outline" onClick={() => resize(height + 40)}>
          Taller
        </Button>
        <Button size="sm" variant="outline" onClick={() => resize(start)}>
          As before
        </Button>
        <p className="text-muted-foreground text-sm tabular-nums">{height}px high</p>
      </div>
    </div>
  );
}
