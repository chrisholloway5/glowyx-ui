"use client";

import { useBreakpointValue } from "glowyx-ui";

const plants = [
  "Aloe vera",
  "Boston fern",
  "Calathea",
  "Dragon tree",
  "Echeveria",
  "Fiddle-leaf fig",
  "Golden pothos",
  "Haworthia",
  "Ivy",
  "Jade plant",
];

export default function UseBreakpointValueExample() {
  // Two full rows, whatever the width: how many to draw is nothing that CSS could say.
  const columns = useBreakpointValue({ base: 2, md: 3, xl: 4 });
  const shown = plants.slice(0, columns * 2);
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <ul
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {shown.map((plant) => (
          <li
            key={plant}
            className="flex h-20 items-end rounded-lg border border-border bg-card p-3 text-card-foreground text-sm"
          >
            {plant}
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-sm">
        {columns} columns, {shown.length} of {plants.length} plants
      </p>
    </div>
  );
}
