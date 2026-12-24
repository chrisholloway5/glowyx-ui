"use client";

import { Separator, useResizeHandle } from "glowyx-ui";
import { useId, useState } from "react";

const folders = ["Inbox", "Waiting for a reply", "Drafts", "Sent", "Archive"];

export default function UseResizeHandleBasic() {
  const pane = useId();
  const [width, setWidth] = useState(150);
  const { handleProps } = useResizeHandle({
    size: width,
    min: 100,
    max: 180,
    controls: pane,
    onResizeEnd: setWidth,
    onReset: () => setWidth(150),
  });
  return (
    <div className="flex min-h-56 w-full max-w-lg rounded-lg border border-border text-sm">
      <div id={pane} className="shrink-0 p-1.5" style={{ width }}>
        <ul>
          {folders.map((folder) => (
            <li key={folder} className="wrap-break-word rounded-md p-1.5">
              {folder}
            </li>
          ))}
        </ul>
      </div>
      {/* It looks thin, but its ::after makes 24px of it to grab. */}
      <Separator
        orientation="vertical"
        {...handleProps}
        aria-label="Width of the folders"
        className="relative border-border border-s bg-transparent after:absolute after:inset-y-0 after:-inset-x-2.5 hover:bg-primary focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring data-[orientation=vertical]:w-1 data-dragging:bg-primary"
      />
      <div className="wrap-break-word min-w-0 flex-1 p-3">
        <p className="font-medium">Boat on Friday</p>
        <p className="mt-1 text-muted-foreground">
          We leave at nine. Bring a coat, it is cold on the water.
        </p>
      </div>
    </div>
  );
}
