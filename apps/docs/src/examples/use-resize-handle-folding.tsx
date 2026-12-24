"use client";

import { Button, Separator, useResizeHandle } from "glowyx-ui";
import { useId, useState } from "react";

const chapters = ["Before you go", "The first day", "Over the pass", "Coming home"];

export default function UseResizeHandleFolding() {
  const pane = useId();
  const [width, setWidth] = useState(150);
  const [lastWidth, setLastWidth] = useState(150);
  const resize = (next: number) => {
    setWidth(next);
    if (next > 0) setLastWidth(next);
  };
  const { handleProps } = useResizeHandle({
    size: width,
    min: 100,
    max: 180,
    collapsible: true,
    controls: pane,
    onResizeEnd: resize,
  });
  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-3">
      <Button
        variant="outline"
        size="sm"
        aria-expanded={width > 0}
        aria-controls={pane}
        onClick={() => setWidth(width > 0 ? 0 : lastWidth)}
      >
        Chapters
      </Button>
      <div className="flex min-h-52 w-full rounded-lg border border-border text-sm">
        <div id={pane} className="shrink-0 overflow-hidden" style={{ width }}>
          {/* Folded, its links can't be reached with Tab either. */}
          <ul hidden={width === 0} className="p-1.5">
            {chapters.map((chapter) => (
              <li key={chapter}>
                <a
                  href={`#${chapter.toLowerCase().replaceAll(" ", "-")}`}
                  className="wrap-break-word block rounded-md p-1.5 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  {chapter}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Separator
          orientation="vertical"
          {...handleProps}
          aria-label="Width of the chapters"
          className="relative border-border border-s bg-transparent after:absolute after:inset-y-0 after:-inset-x-2.5 hover:bg-primary focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring data-[orientation=vertical]:w-1 data-dragging:bg-primary"
        />
        <p className="wrap-break-word min-w-0 flex-1 p-3 leading-6">
          The path is dry until June. Drag the line to the edge and the chapters fold away.
        </p>
      </div>
    </div>
  );
}
