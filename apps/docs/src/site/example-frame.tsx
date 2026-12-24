"use client";

import type { MouseEvent, ReactNode } from "react";

/** A link to a page of the app that an example is part of, such as "/team". Here there is no such page. */
function stay(event: MouseEvent) {
  if ((event.target as Element).closest('a[href^="/"]')) event.preventDefault();
}

/** The box an example runs in. Its links can be pressed, and those of a made-up app lead nowhere. */
export function ExampleFrame({ children }: { children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only keeps links from leading to nothing
    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link is a click too
    <div
      data-example=""
      onClick={stay}
      className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-background p-6 sm:p-10"
    >
      {children}
    </div>
  );
}
