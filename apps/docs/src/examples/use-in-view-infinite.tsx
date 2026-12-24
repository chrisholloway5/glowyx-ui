"use client";

import { Button, ScrollArea, useInView } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const all = Array.from({ length: 40 }, (_, index) => ({
  id: 2040 - index,
  items: 1 + ((index * 7) % 5),
}));

export default function UseInViewInfinite() {
  const list = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const nearEnd = useInView(end, { root: list, rootMargin: "0px 0px 40px 0px" });
  const [count, setCount] = useState(10);
  const [asked, setAsked] = useState(false);
  const done = count >= all.length;
  const loading = !done && (nearEnd || asked);

  // Runs again after each page, so a page too short to push the end away brings the next one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: count starts the next page
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setCount((count) => count + 10);
      setAsked(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [loading, count]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p role="status" className="text-muted-foreground text-sm">
        {count} of {all.length} orders
      </p>
      <ScrollArea
        viewportRef={list}
        aria-label="Orders"
        className="h-64 w-full rounded-lg border border-border"
      >
        <ul className="divide-y divide-border text-sm">
          {all.slice(0, count).map(({ id, items }) => (
            <li key={id} className="flex justify-between gap-4 px-4 py-2.5">
              <span className="font-medium tabular-nums">Order {id}</span>
              <span className="text-muted-foreground">
                {items} {items === 1 ? "item" : "items"}
              </span>
            </li>
          ))}
        </ul>
        <div ref={end} className="flex justify-center p-3">
          <Button
            variant="outline"
            size="sm"
            loading={loading}
            disabled={done}
            focusableWhenDisabled
            onClick={() => setAsked(true)}
          >
            {done ? "That's all of them" : "Load more"}
          </Button>
        </div>
      </ScrollArea>
    </div>
  );
}
