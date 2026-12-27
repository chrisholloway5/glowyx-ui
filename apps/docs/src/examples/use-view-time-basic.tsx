"use client";

import { ScrollArea, useViewTime } from "glowyx-ui";
import { useRef } from "react";

export default function UseViewTimeBasic() {
  const card = useRef<HTMLDivElement>(null);
  // Five seconds, so that you see it stop. The default is 30.
  const seconds = useViewTime(card, { idleAfter: 5000 });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        The glaze:{" "}
        <span className="font-medium text-foreground tabular-nums">
          {seconds} {seconds === 1 ? "second" : "seconds"}
        </span>
      </p>
      <ScrollArea
        aria-label="Notes on the kiln"
        className="h-44 w-full rounded-lg border border-border"
      >
        <div className="flex flex-col gap-4 p-4 leading-7">
          <p>
            The first firing of the year is always the slowest. The kiln has stood cold since
            November, and the bricks hold the damp of the whole winter.
          </p>
          <div
            ref={card}
            className="flex flex-col gap-1 rounded-md border border-border bg-muted p-4"
          >
            <h3 className="font-medium">The glaze</h3>
            <p className="text-sm">
              The seconds above run while half of this card is in view and you are there. Leave the
              mouse and the keys alone for five seconds, and they stop.
            </p>
          </div>
          <p>
            We light it at dawn and wait. By noon the first bowls come out, and whatever survives
            goes to the shelf.
          </p>
        </div>
      </ScrollArea>
    </div>
  );
}
