"use client";

import { ScrollArea, useScrollState } from "glowyx-ui";
import { useRef } from "react";

export default function UseScrollStateBasic() {
  const viewport = useRef<HTMLDivElement>(null);
  // Without a target it watches the page, which is what a header of your site needs.
  const { atStart } = useScrollState({ target: viewport });
  return (
    <div className="flex h-64 w-full max-w-sm flex-col overflow-hidden rounded-lg border border-border">
      <p
        className={`border-b px-4 py-3 font-medium text-sm transition-colors motion-reduce:transition-none ${
          atStart ? "border-transparent" : "border-border bg-muted"
        }`}
      >
        Notes from the harbour
      </p>
      <ScrollArea aria-label="Notes from the harbour" viewportRef={viewport} className="flex-1">
        <div className="flex flex-col gap-4 px-4 pb-4 text-sm leading-6">
          <p>The ferry was late again, and nobody on the quay seemed to mind.</p>
          <p>
            Two men mended a net that must be older than both of them. They worked from its ends
            towards the middle and met there around noon.
          </p>
          <p>
            By then the wind had turned. The flags on the customs house, which had hung still all
            morning, stood out straight and pointed at the sea.
          </p>
          <p>When the ferry came in, the net was in the water.</p>
        </div>
      </ScrollArea>
    </div>
  );
}
