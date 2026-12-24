"use client";

import { ScrollArea, Skeleton, useInView } from "glowyx-ui";
import { useRef } from "react";

function Street() {
  return (
    <svg viewBox="0 0 320 160" role="img" className="size-full rounded-md bg-muted">
      <title>Map: the workshop is on Mill Lane, just north of the river</title>
      <path
        d="M0 126c70-30 130 22 200-4s90-14 120-22"
        className="fill-none stroke-info/40"
        strokeWidth="22"
      />
      <path
        d="M0 62h320M96 0v160M232 0v160"
        className="fill-none stroke-background"
        strokeWidth="9"
      />
      <circle cx="96" cy="62" r="9" className="fill-primary stroke-background" strokeWidth="3" />
    </svg>
  );
}

export default function UseInViewOnce() {
  const page = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const near = useInView(place, { once: true, root: page, rootMargin: "40px 0px" });
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p role="status" className="text-muted-foreground text-sm">
        {near ? "The map has loaded, and stays." : "The map hasn't loaded yet."}
      </p>
      <ScrollArea
        viewportRef={page}
        aria-label="How to find us"
        className="h-36 w-full rounded-lg border border-border"
      >
        <div className="flex flex-col gap-4 p-4 text-sm leading-6">
          <p>
            The workshop is a ten-minute walk from the station. Leave by the south exit and follow
            the canal until you see the red doors of the old fire station.
          </p>
          <p>
            Turn left into Mill Lane. We are the third house, behind the plane trees. The bell
            sticks a little, so press it firmly.
          </p>
          <p>If you come by car, the yard has room for three. Please leave the gate free.</p>
          <div ref={place} className="h-40">
            {near ? <Street /> : <Skeleton className="size-full" />}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
