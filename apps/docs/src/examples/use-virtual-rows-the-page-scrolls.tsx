"use client";

import { Button, useVirtualRows } from "glowyx-ui";
import { useState } from "react";

const plants = ["Sea holly", "Lady's mantle", "Bog myrtle", "Harebell", "Wood avens", "Yarrow"];
const beds = ["the south wall", "the pond", "the old greenhouse", "the gate"];

const sightings = Array.from({ length: 2000 }, (_, index) => ({
  id: index + 1,
  plant: plants[index % plants.length],
  bed: beds[index % beds.length],
}));

export default function UseVirtualRowsThePageScrolls() {
  const [open, setOpen] = useState(false);
  const count = open ? sightings.length : 5;
  const { items, before, after } = useVirtualRows({
    count,
    getKey: (index) => sightings[index]?.id ?? index,
    estimate: 65,
    scroller: "page",
    initialCount: 5,
  });
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Show five" : "Show all 2,000 in the page"}
      </Button>
      <ol
        aria-label="Plants seen"
        className="w-full"
        style={{ paddingTop: before, paddingBottom: after }}
      >
        {items.map(({ index, key, measure }) => (
          <li
            key={key}
            ref={measure}
            aria-setsize={count}
            aria-posinset={index + 1}
            className="border-border border-b py-3 text-sm"
          >
            <p className="font-medium">
              {index + 1}. {sightings[index]?.plant}
            </p>
            <p className="text-muted-foreground">Seen by {sightings[index]?.bed}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
