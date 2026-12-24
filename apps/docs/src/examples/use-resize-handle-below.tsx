"use client";

import { Separator, useResizeHandle } from "glowyx-ui";
import { useId, useState } from "react";

const lines = ["Checked 48 files", "2 warnings in 1 file", "Built in 1.4 s", "Waiting for changes"];

export default function UseResizeHandleBelow() {
  const pane = useId();
  const [height, setHeight] = useState(120);
  const { handleProps } = useResizeHandle({
    orientation: "horizontal",
    side: "end",
    size: height,
    min: 64,
    max: 200,
    controls: pane,
    onResizeEnd: setHeight,
  });
  return (
    <div className="flex h-72 w-full max-w-lg flex-col rounded-lg border border-border text-sm">
      <p className="min-h-0 flex-1 overflow-hidden p-4">
        The output below grows as you drag its upper edge.
      </p>
      <Separator
        {...handleProps}
        aria-label="Height of the output"
        className="relative border-border border-b bg-transparent after:absolute after:inset-x-0 after:-inset-y-2.5 hover:bg-primary focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring data-[orientation=horizontal]:h-1 data-dragging:bg-primary"
      />
      <section
        id={pane}
        aria-label="Output"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="shrink-0 overflow-y-auto rounded-b-[inherit] bg-muted px-4 py-3 font-mono text-xs leading-6 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
        style={{ height }}
      >
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </section>
    </div>
  );
}
