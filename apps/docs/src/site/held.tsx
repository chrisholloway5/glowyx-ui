"use client";

import { Button } from "glowyx-ui";
import { Play } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { MadeUpLinks } from "./made-up-links";
import { useMotionPaused } from "./motion";

/**
 * The box of an example. While motion is paused for the whole site, one that moves without end waits
 * for a press of its own. The stylesheet holds it still until the script knows of the pause.
 */
export function Held({
  moves,
  className,
  children,
}: {
  moves: boolean;
  className?: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [told, setTold] = useState(false);
  const waits = useMotionPaused() && moves && !told;

  useEffect(() => {
    // The button that had the focus is gone.
    if (told) box.current?.focus();
  }, [told]);

  return (
    <div
      ref={box}
      tabIndex={-1}
      data-held={moves && !told ? "" : undefined}
      className="rounded-lg outline-none"
    >
      <MadeUpLinks className={className}>
        {waits ? (
          <Button variant="outline" onClick={() => setTold(true)}>
            <Play aria-hidden="true" />
            Play<span className="sr-only"> this example</span>
          </Button>
        ) : (
          children
        )}
      </MadeUpLinks>
    </div>
  );
}
