"use client";

import { SegmentedControl, SegmentedControlItem, StickyBar } from "glowyx-ui";
import { useState } from "react";

const walks = [
  { name: "Round the reservoir", km: 6 },
  { name: "Mill lane and back", km: 4 },
  { name: "The ridge at sunrise", km: 11 },
  { name: "Three bridges", km: 8 },
  { name: "Old railway line", km: 14 },
  { name: "Orchards in bloom", km: 5 },
  { name: "Down to the harbour", km: 7 },
  { name: "Heath and heather", km: 9 },
  { name: "Quarry steps", km: 3 },
  { name: "To the lighthouse", km: 12 },
];

export default function StickyBarBasic() {
  const [length, setLength] = useState("all");
  const shown = walks.filter(
    ({ km }) => length === "all" || (length === "short" ? km < 8 : km >= 8),
  );
  return (
    // Stands for the page. In an app, leave this frame out.
    <div className="h-96 w-full max-w-md overflow-y-auto rounded-xl border border-border bg-background">
      <div className="px-5 pt-6 pb-2">
        <h3 className="font-semibold text-2xl">Walks near you</h3>
        <p className="mt-1 text-muted-foreground text-sm">All of them start at a bus stop.</p>
      </div>
      <StickyBar variant="surface" className="px-5 py-3">
        <SegmentedControl
          aria-label="Length"
          size="sm"
          value={length}
          onValueChange={(next) => setLength(next as string)}
        >
          <SegmentedControlItem value="all">All</SegmentedControlItem>
          <SegmentedControlItem value="short">Short</SegmentedControlItem>
          <SegmentedControlItem value="long">Long</SegmentedControlItem>
        </SegmentedControl>
      </StickyBar>
      <ul className="divide-y divide-border px-5 pb-4">
        {shown.map(({ name, km }) => (
          <li key={name}>
            <a
              href="#walk"
              className="flex min-h-14 items-center justify-between gap-4 rounded-sm text-sm focus-visible:outline-3 focus-visible:outline-ring"
            >
              {name}
              <span className="text-muted-foreground tabular-nums">{km} km</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
