"use client";

import { LoadMore } from "glowyx-ui";
import { useRef, useState } from "react";

const total = 48;
const kinds = ["Invoice paid", "Seat added", "Plan changed", "Export finished"];

export default function LoadMoreAuto() {
  const [count, setCount] = useState(8);
  const box = useRef<HTMLElement>(null);
  return (
    <section
      ref={box}
      aria-label="Activity"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
      tabIndex={0}
      className="relative h-80 w-full max-w-sm overflow-y-auto rounded-xl border border-border bg-card px-5 text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <ul className="divide-y divide-border">
        {Array.from({ length: count }, (_, i) => total - i).map((number) => (
          <li key={number} className="flex justify-between gap-4 py-3 text-sm">
            <span>{kinds[number % kinds.length]}</span>
            <span className="text-muted-foreground tabular-nums">No. {number}</span>
          </li>
        ))}
      </ul>
      {/* Twice by itself, then it waits for a press. */}
      <LoadMore
        auto={2}
        ahead={80}
        variant="progress"
        target={box}
        hasMore={count < total}
        loaded={count}
        total={total}
        onLoadMore={async () => {
          await new Promise((done) => setTimeout(done, 700));
          setCount((count) => Math.min(total, count + 8));
        }}
      />
    </section>
  );
}
