"use client";

import { ScrollArea, useScrollState } from "glowyx-ui";
import { useEffect, useRef } from "react";

export default function UseScrollStateProgress() {
  const viewport = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const { subscribe } = useScrollState({ target: viewport });

  // Written straight to the element: nothing renders while people scroll.
  useEffect(
    () =>
      subscribe((progress) => {
        bar.current?.style.setProperty("scale", `${progress} 1`);
      }),
    [subscribe],
  );

  return (
    <div className="w-full max-w-sm overflow-hidden rounded-lg border border-border">
      <div
        ref={bar}
        className="h-1 origin-left bg-primary rtl:origin-right forced-colors:bg-[Highlight]"
        style={{ scale: "0 1" }}
      />
      <ScrollArea aria-label="How to sharpen a knife" viewportRef={viewport} className="h-56">
        <div className="flex flex-col gap-4 p-4 text-sm leading-6">
          <p>Soak the stone until no more bubbles rise. That takes about ten minutes.</p>
          <p>
            Lay the blade on it at the angle of two stacked coins. Push it away from you along the
            whole length, as if to shave a thin slice off the stone.
          </p>
          <p>
            Ten strokes on one side, ten on the other. Keep the stone wet. The grey water does the
            work, so don't wipe it off.
          </p>
          <p>Try the edge on a tomato. It should go through the skin without any pressure.</p>
        </div>
      </ScrollArea>
    </div>
  );
}
