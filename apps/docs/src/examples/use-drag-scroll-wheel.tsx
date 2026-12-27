"use client";

import { useDragScroll } from "glowyx-ui";
import { useRef } from "react";

const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const jobs: Record<number, string[]> = {
  0: ["Sow the peas", "Turn the compost"],
  2: ["Fetch the netting"],
  3: ["Prune the pears", "Mend the gate", "Order seed potatoes"],
  5: ["Open day, from ten"],
  8: ["Plant the garlic"],
  9: ["Clean the greenhouse", "Oil the shears"],
  12: ["Swap seeds with the neighbours"],
};

export default function UseDragScrollWheel() {
  const board = useRef<HTMLElement>(null);
  const dragging = useDragScroll(board, { wheel: true });

  return (
    <section
      ref={board}
      aria-label="Two weeks in the garden"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className={`w-full max-w-2xl overflow-x-auto rounded-xl border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
    >
      <ol className="flex w-max divide-x divide-border">
        {Array.from({ length: 14 }, (_, day) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a day is its place in the row
          <li key={day} className="min-h-44 w-36 p-3 text-sm">
            <p className="mb-2 text-muted-foreground">
              {names[day % 7]} <span className="tabular-nums">{day + 3}</span>
            </p>
            <ul className="flex flex-col gap-2">
              {jobs[day]?.map((job) => (
                <li key={job} className="rounded-md bg-muted p-2 forced-colors:border">
                  {job}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
