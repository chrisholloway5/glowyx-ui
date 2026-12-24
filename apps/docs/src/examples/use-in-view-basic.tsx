"use client";

import { Badge, ScrollArea, useInView } from "glowyx-ui";
import { useRef } from "react";

export default function UseInViewBasic() {
  const photo = useRef<HTMLDivElement>(null);
  const inView = useInView(photo);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <p role="status">
        <Badge variant={inView ? "success" : "secondary"}>
          {inView ? "The photo is in view" : "The photo is out of view"}
        </Badge>
      </p>
      <ScrollArea
        aria-label="A story with a photo"
        className="h-44 w-full rounded-lg border border-border"
      >
        <div className="flex flex-col gap-4 p-4 leading-7">
          <p>
            The first firing of the year is always the slowest. The kiln has stood cold since
            November, and the bricks hold the damp of the whole winter.
          </p>
          <p>We light it at dawn and wait. Scroll down to see what came out.</p>
          <div
            ref={photo}
            className="flex h-24 items-center justify-center rounded-md bg-muted text-muted-foreground"
          >
            Photo of the bowls
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
