"use client";

import { SegmentedControl, SegmentedControlItem, useLayoutMotion } from "glowyx-ui";
import { useRef, useState } from "react";

const walks = [
  { name: "Harbour loop", km: 4.2, minutes: 55 },
  { name: "Mill valley", km: 9.8, minutes: 150 },
  { name: "Castle steps", km: 2.1, minutes: 60 },
  { name: "Lighthouse path", km: 6.5, minutes: 95 },
];

type Order = "name" | "km" | "minutes";

export default function UseLayoutMotionSort() {
  const [order, setOrder] = useState<Order>("name");
  const list = useRef<HTMLOListElement>(null);
  const measure = useLayoutMotion(list);
  const sorted = [...walks].sort((a, b) =>
    order === "name" ? a.name.localeCompare(b.name, "en") : a[order] - b[order],
  );

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <SegmentedControl
        aria-label="Sort by"
        value={order}
        onValueChange={(next) => {
          measure();
          setOrder(next as Order);
        }}
      >
        <SegmentedControlItem value="name">Name</SegmentedControlItem>
        <SegmentedControlItem value="km">Length</SegmentedControlItem>
        <SegmentedControlItem value="minutes">Time</SegmentedControlItem>
      </SegmentedControl>
      <ol ref={list} className="flex flex-col gap-2">
        {sorted.map(({ name, km, minutes }) => (
          <li
            key={name}
            data-motion-key={name}
            className="flex justify-between gap-4 rounded-lg border border-border bg-card p-3 text-card-foreground text-sm"
          >
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground tabular-nums">
              {km} km, {minutes} min
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
