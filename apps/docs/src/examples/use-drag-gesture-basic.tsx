"use client";

import { Button, useDragGesture } from "glowyx-ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type CSSProperties, useRef, useState } from "react";

const walks = [
  {
    name: "Round the reservoir",
    length: "9 km",
    text: "Flat all the way, with a café at the dam.",
  },
  {
    name: "The old railway",
    length: "6 km",
    text: "Two tunnels and a long bridge. Bring a torch.",
  },
  {
    name: "Up to the beacon",
    length: "4 km",
    text: "Steep, short, and the best view of the coast.",
  },
];

export default function UseDragGestureBasic() {
  const [page, setPage] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLUListElement>(null);

  const go = (to: number) => setPage(Math.min(walks.length - 1, Math.max(0, to)));
  const moveTo = (translate: string) => {
    if (row.current) row.current.style.translate = translate;
  };

  useDragGesture(box, {
    onMove: ({ dx }) => moveTo(`${dx}px`),
    onEnd: ({ dx, vx, canceled }) => {
      moveTo("");
      // Where it would come to rest: a short, quick flick turns the page too.
      const far = dx + vx / 5;
      if (canceled || !box.current || Math.abs(far) < box.current.offsetWidth / 3) return;
      const rtl = getComputedStyle(box.current).direction === "rtl";
      go(page + (far < 0 === rtl ? -1 : 1));
    },
  });

  return (
    <section aria-label="Walks" className="flex w-full max-w-sm flex-col gap-3">
      <div
        ref={box}
        className="group cursor-grab overflow-hidden rounded-xl border border-border bg-card data-dragging:cursor-grabbing"
      >
        <ul
          ref={row}
          style={{ "--page": page } as CSSProperties}
          className="flex transition-[transform,translate] duration-300 [transform:translateX(calc(var(--page)*-100%))] group-data-dragging:transition-none motion-reduce:transition-none rtl:[transform:translateX(calc(var(--page)*100%))]"
        >
          {walks.map(({ name, length, text }, i) => (
            <li key={name} aria-hidden={i !== page} className="w-full shrink-0 p-6">
              <p className="font-semibold text-lg">{name}</p>
              <p className="text-muted-foreground text-sm">{length}</p>
              <p className="mt-3 text-sm">{text}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Previous walk"
          disabled={page === 0}
          focusableWhenDisabled
          onClick={() => go(page - 1)}
        >
          <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
        </Button>
        <p aria-live="polite" className="text-muted-foreground text-sm tabular-nums">
          Walk {page + 1} of {walks.length}
        </p>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Next walk"
          disabled={page === walks.length - 1}
          focusableWhenDisabled
          onClick={() => go(page + 1)}
        >
          <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
        </Button>
      </div>
    </section>
  );
}
