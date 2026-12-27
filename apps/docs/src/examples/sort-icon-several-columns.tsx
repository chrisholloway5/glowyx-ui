"use client";

import { Button, SortIcon } from "glowyx-ui";
import { useState } from "react";

const columns = ["Country", "City", "Guests"];
type Sort = { column: string; down: boolean };

export default function SortIconSeveralColumns() {
  // The first one counts most.
  const [sorts, setSorts] = useState<Sort[]>([
    { column: "Country", down: false },
    { column: "Guests", down: true },
  ]);

  /** Up, down, and out again. */
  function press(column: string) {
    const now = sorts.find((sort) => sort.column === column);
    if (!now) setSorts([...sorts, { column, down: false }]);
    else if (now.down) setSorts(sorts.filter((sort) => sort !== now));
    else setSorts(sorts.map((sort) => (sort === now ? { column, down: true } : sort)));
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for the fields of a form. */}
      <div role="group" aria-label="Sort by" className="flex flex-wrap justify-center gap-2">
        {columns.map((column) => {
          const place = sorts.findIndex((sort) => sort.column === column);
          const direction = place < 0 ? "none" : sorts[place]?.down ? "descending" : "ascending";
          return (
            <Button key={column} variant="outline" size="sm" onClick={() => press(column)}>
              {column}
              <SortIcon size="sm" direction={direction} order={place < 0 ? null : place + 1} />
            </Button>
          );
        })}
      </div>
      <p role="status" className="text-center text-muted-foreground text-sm">
        {sorts.length === 0
          ? "Not sorted"
          : `Sorted by ${sorts
              .map(({ column, down }) => `${column.toLowerCase()} ${down ? "down" : "up"}`)
              .join(", then ")}`}
      </p>
    </div>
  );
}
