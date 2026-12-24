"use client";

import { Button, ScrollArea, Toggle, useTargetRect } from "glowyx-ui";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function UseTargetRectBasic() {
  const box = useRef<HTMLDivElement>(null);
  const { rect } = useTargetRect(box, { padding: 6 });
  const [moved, setMoved] = useState(false);
  const [large, setLarge] = useState(false);
  const [shown, setShown] = useState(true);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setMoved(!moved)}>
          Move
        </Button>
        <Button variant="outline" size="sm" onClick={() => setLarge(!large)}>
          Resize
        </Button>
        <Toggle
          size="sm"
          variant="outline"
          pressed={!shown}
          onPressedChange={(hidden) => setShown(!hidden)}
        >
          Hide
        </Toggle>
      </div>
      <ScrollArea aria-label="Board" className="h-56 rounded-lg border border-border bg-muted/40">
        <div className="h-96 p-8">
          {shown && (
            <div
              ref={box}
              className={`flex items-center justify-center rounded-md border border-border bg-card text-card-foreground text-sm transition-all duration-500 motion-reduce:transition-none ${
                large ? "h-28 w-44" : "h-16 w-28"
              } ${moved ? "ms-20 mt-16" : ""}`}
            >
              Scroll me
            </div>
          )}
        </div>
      </ScrollArea>
      {rect &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-10 rounded-lg outline-2 outline-primary"
            style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          />,
          document.body,
        )}
    </div>
  );
}
