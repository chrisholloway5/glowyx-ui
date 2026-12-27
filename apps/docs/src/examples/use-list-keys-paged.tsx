"use client";

import { Button, useListKeys } from "glowyx-ui";
import { useRef, useState } from "react";

const cities = ["Accra", "Bergen", "Cusco", "Dakar", "Evora", "Fukuoka", "Ghent", "Hobart"];

const ROW =
  "rounded-md border border-border px-3 py-2 aria-selected:border-primary aria-selected:font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export default function UseListKeysPaged() {
  const [count, setCount] = useState(3);
  const rows = useRef<HTMLDivElement>(null);
  const loaded = cities.slice(0, count);
  const list = useListKeys({
    ids: loaded,
    label: "Offices",
    onReveal: (city) =>
      rows.current
        ?.querySelector(`[data-list-row="${city}"]`)
        ?.scrollIntoView({ block: "nearest" }),
  });

  return (
    <div ref={rows} className="flex w-full max-w-xs flex-col gap-3">
      {/* Without columns a row is what takes the focus. */}
      <div {...list.listProps} className="flex max-h-48 flex-col gap-1 overflow-y-auto p-1">
        {loaded.map((city) => (
          <div key={city} {...list.rowProps(city)} className={ROW}>
            <div {...list.cellProps(city, "city")}>
              {list.selected.includes(city) ? `✓ ${city}` : city}
            </div>
          </div>
        ))}
      </div>
      <Button
        variant="outline"
        className="self-start"
        disabled={count >= cities.length}
        focusableWhenDisabled
        onClick={() => setCount(count + 3)}
      >
        Load more
      </Button>
      <p className="text-muted-foreground text-sm">
        {list.selected.length} chosen of {loaded.length} loaded. Shift and Space choose.
      </p>
    </div>
  );
}
