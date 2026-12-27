"use client";

import { Button, useViewTransition } from "glowyx-ui";
import { ArrowDownUpIcon } from "lucide-react";
import { useState } from "react";

const people = [
  { id: "mara", name: "Mara", points: 412 },
  { id: "ivo", name: "Ivo", points: 387 },
  { id: "lena", name: "Lena", points: 455 },
  { id: "tarek", name: "Tarek", points: 298 },
];

export default function UseViewTransitionOrder() {
  const { transition } = useViewTransition();
  const [isByName, setIsByName] = useState(true);
  const rows = [...people].sort((a, b) =>
    isByName ? a.name.localeCompare(b.name) : b.points - a.points,
  );

  return (
    <div className="flex w-72 max-w-full flex-col gap-3">
      <Button
        variant="outline"
        className="self-start"
        onClick={() => transition(() => setIsByName((before) => !before))}
      >
        <ArrowDownUpIcon aria-hidden="true" />
        {isByName ? "Sort by points" : "Sort by name"}
      </Button>
      <ol className="flex flex-col gap-2">
        {rows.map((row) => (
          <li
            key={row.id}
            // A name of its own for each row, and the browser moves it to its new place.
            style={{ viewTransitionName: `points-${row.id}` }}
            className="flex justify-between rounded-md border border-border bg-card px-3 py-2 text-sm"
          >
            {row.name}
            <span className="text-muted-foreground tabular-nums">{row.points}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
