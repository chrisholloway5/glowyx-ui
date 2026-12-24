"use client";

import { Badge, OverflowList } from "glowyx-ui";

const stops = ["Lisbon", "Coimbra", "Aveiro", "Porto", "Braga", "Viana do Castelo", "Vigo"];

export default function OverflowListMiddle() {
  return (
    <div className="w-full max-w-sm rounded-xl border border-border p-4">
      <p className="font-medium text-sm">The coast line, 312 km</p>
      <OverflowList
        items={stops}
        from="middle"
        min={2}
        labels={{ more: (count) => `${count} more stops` }}
        render={<ol />}
        aria-label="Stops"
        gap={1.5}
        className="mt-2"
      >
        {(stop) => <Badge variant="secondary">{stop}</Badge>}
      </OverflowList>
    </div>
  );
}
