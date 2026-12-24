"use client";

import { Button, ScrollArea, useVirtualRows } from "glowyx-ui";
import { useRef } from "react";

const things = ["Hinge", "Bracket", "Wood screw", "Castor", "Drawer runner", "Shelf pin", "Handle"];

const parts = Array.from({ length: 10_000 }, (_, index) => ({
  id: `P-${String(index + 1).padStart(5, "0")}`,
  name: things[index % things.length],
  stock: (index * 37) % 240,
}));

export default function UseVirtualRowsFixedHeight() {
  const box = useRef<HTMLDivElement>(null);
  const { items, before, after, scrollToIndex } = useVirtualRows({
    count: parts.length,
    getKey: (index) => parts[index]?.id ?? index,
    estimate: 40,
    scroller: box,
  });
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => scrollToIndex(0)}>
          First part
        </Button>
        <Button variant="outline" size="sm" onClick={() => scrollToIndex(4999)}>
          Part 5,000
        </Button>
        <Button variant="outline" size="sm" onClick={() => scrollToIndex(9999)}>
          Last part
        </Button>
      </div>
      <ScrollArea
        viewportRef={box}
        aria-label="Parts"
        className="h-80 rounded-lg border border-border"
      >
        <ul style={{ paddingTop: before, paddingBottom: after }}>
          {items.map(({ index, key, measure }) => {
            const part = parts[index];
            return (
              <li
                key={key}
                ref={measure}
                aria-setsize={parts.length}
                aria-posinset={index + 1}
                className="flex h-10 items-center gap-4 border-border border-b px-4 text-sm"
              >
                <span className="text-muted-foreground tabular-nums">{part?.id}</span>
                <span className="min-w-0 flex-1 truncate">{part?.name}</span>
                <span className="tabular-nums">{part?.stock}</span>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </div>
  );
}
