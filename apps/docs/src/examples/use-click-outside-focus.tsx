"use client";

import { Button, Link, useClickOutside } from "glowyx-ui";
import { useId, useRef, useState } from "react";

export default function UseClickOutsideFocus() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  useClickOutside(box, () => setOpen(false), { enabled: open, focus: true });

  return (
    <div className="flex min-h-56 w-full max-w-xs flex-col items-start gap-3">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only hears Escape from the controls inside. */}
      <div
        ref={box}
        className="relative"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open) return;
          setOpen(false);
          button.current?.focus();
        }}
      >
        <Button
          ref={button}
          variant="outline"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          Our workshops
        </Button>
        <ul
          id={id}
          hidden={!open}
          className="absolute start-0 top-full z-10 mt-2 w-56 space-y-3 rounded-lg border border-border bg-popover p-4 text-popover-foreground text-sm shadow-md"
        >
          <li>
            <Link href="#pottery">Pottery for beginners</Link>
          </li>
          <li>
            <Link href="#bookbinding">Bookbinding</Link>
          </li>
        </ul>
      </div>
      <Button variant="ghost">Book a visit</Button>
    </div>
  );
}
