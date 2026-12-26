"use client";

import { SegmentedControl, SegmentedControlItem, SmoothList, SmoothListItem } from "glowyx-ui";
import { useState } from "react";

const letters = [
  { id: 1, from: "Water works", subject: "Your meter is read on Tuesday", day: 12 },
  { id: 2, from: "Bruna Sá", subject: "The photographs from the lake", day: 14 },
  { id: 3, from: "City library", subject: "Two books are waiting for you", day: 9 },
  { id: 4, from: "Milo Aster", subject: "Can we move lunch to one?", day: 15 },
];

const orders = {
  newest: (a: (typeof letters)[number], b: (typeof letters)[number]) => b.day - a.day,
  oldest: (a: (typeof letters)[number], b: (typeof letters)[number]) => a.day - b.day,
  name: (a: (typeof letters)[number], b: (typeof letters)[number]) =>
    a.from.localeCompare(b.from, "en"),
};

export default function SmoothListSort() {
  const [order, setOrder] = useState<keyof typeof orders>("newest");

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <SegmentedControl aria-label="Sort by" value={order} onValueChange={setOrder}>
        <SegmentedControlItem value="newest">Newest</SegmentedControlItem>
        <SegmentedControlItem value="oldest">Oldest</SegmentedControlItem>
        <SegmentedControlItem value="name">Name</SegmentedControlItem>
      </SegmentedControl>
      <SmoothList render={<ol />} className="flex flex-col gap-2">
        {[...letters].sort(orders[order]).map(({ id, from, subject, day }) => (
          <SmoothListItem
            key={id}
            className="grid grid-cols-[1fr_auto] gap-x-4 rounded-lg border border-border bg-card p-3 text-card-foreground text-sm"
          >
            <span className="font-medium">{from}</span>
            <time dateTime={`2026-03-${day}`} className="text-muted-foreground tabular-nums">
              {day} March
            </time>
            <span className="col-span-2 text-muted-foreground">{subject}</span>
          </SmoothListItem>
        ))}
      </SmoothList>
    </div>
  );
}
