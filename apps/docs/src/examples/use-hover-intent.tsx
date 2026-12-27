"use client";

import { useHover } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseHoverIntent() {
  const ref = useRef<HTMLDivElement>(null);
  // A pointer on its way elsewhere is gone before 400 ms. A short slip off the card is forgiven.
  const hovered = useHover(ref, { openDelay: 400, closeDelay: 200 });
  // The press is for fingers and keys, which don't hover.
  const [pressed, setPressed] = useState(false);
  const open = hovered || pressed;

  return (
    <div
      ref={ref}
      className="flex w-full max-w-xs flex-col gap-2 rounded-lg border border-border bg-card p-4"
    >
      <button
        type="button"
        aria-expanded={open}
        className="min-h-6 self-start rounded-sm font-medium underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setPressed(!pressed)}
      >
        Autumn release
      </button>
      {open && (
        <p className="text-muted-foreground text-sm">
          Twelve changes are ready and two wait for a review. It goes out on Thursday.
        </p>
      )}
    </div>
  );
}
