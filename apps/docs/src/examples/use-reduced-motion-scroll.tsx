"use client";

import { Button, ScrollArea, useReducedMotion } from "glowyx-ui";
import { useRef } from "react";

const stops = ["Harbour", "Market", "Old Town", "Museum", "Park", "Station", "Airport"];

export default function UseReducedMotionScroll() {
  const viewport = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const behavior = reduced ? "instant" : "smooth";
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <ScrollArea aria-label="Stops" viewportRef={viewport} className="h-40 rounded-lg border">
        <ol className="p-2">
          {stops.map((stop) => (
            <li key={stop} className="px-2 py-2.5">
              {stop}
            </li>
          ))}
        </ol>
      </ScrollArea>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => viewport.current?.scrollTo({ top: 0, behavior })}
        >
          First stop
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            viewport.current?.scrollTo({ top: viewport.current.scrollHeight, behavior })
          }
        >
          Last stop
        </Button>
      </div>
    </div>
  );
}
