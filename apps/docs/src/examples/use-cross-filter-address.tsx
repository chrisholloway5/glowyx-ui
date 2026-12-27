"use client";

import { Button, useCrossFilter } from "glowyx-ui";
import { useEffect, useState } from "react";

interface Sale {
  id: number;
  city: string;
  region: string;
}

const sales: Sale[] = [
  { id: 1, city: "Lisbon", region: "South" },
  { id: 2, city: "Porto", region: "North" },
  { id: 3, city: "Faro", region: "South" },
  { id: 4, city: "Braga", region: "North" },
];

const dimensions = {
  region: { value: (row: Sale) => row.region },
  city: { value: (row: Sale) => row.city },
};

/** Reads the filters from the address, so that a link opens the same view. */
function readAddress(): Record<string, { in: readonly (string | number)[] }> {
  if (typeof window === "undefined") return {};
  const found: Record<string, { in: readonly (string | number)[] }> = {};
  const search = new URLSearchParams(window.location.search);
  search.forEach((value, name) => {
    const list = value.split(",").filter((part) => part !== "");
    if (list.length > 0) found[name] = { in: list };
  });
  return found;
}

export default function UseCrossFilterAddress() {
  // Read once, before the first render of the hook, so that the first answer is already filtered.
  const [initial] = useState(readAddress);
  const { rows, rowsFor, filters, setFilter, clear, count, total } = useCrossFilter(sales, dimensions, {
    defaultFilters: initial,
  });

  // The hook knows nothing of the address: this line is the app's own.
  useEffect(() => {
    const search = new URLSearchParams();
    for (const name of Object.keys(filters)) {
      const filter = filters[name];
      if ("in" in filter) search.set(name, filter.in.join(","));
    }
    const query = search.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [filters]);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-muted-foreground text-sm">
          {count} of {total} rows
        </p>
        <Button variant="outline" size="sm" onClick={clear} disabled={count === total}>
          Clear filters
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {["North", "South"].map((region) => {
          const filter = filters.region;
          const on = typeof filter === "object" && filter !== null && "in" in filter && filter.in.includes(region);
          return (
            <Button
              key={region}
              variant={on ? "default" : "outline"}
              size="sm"
              aria-pressed={on}
              onClick={() => setFilter("region", on ? null : { in: [region] })}
            >
              {region}
            </Button>
          );
        })}
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        {rowsFor("city").map((row) => (
          <li key={row.id} className="flex justify-between gap-2">
            <span>{row.city}</span>
            <span className="text-muted-foreground">{row.region}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
